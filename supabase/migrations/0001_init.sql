create extension if not exists btree_gist;

create table profiles (id uuid primary key references auth.users on delete cascade, full_name text not null default '', email text not null unique, phone text, role text not null default 'customer' check (role in ('customer','admin')), is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table admin_users (id uuid primary key references profiles on delete cascade, username text not null unique, must_change_password boolean not null default true, created_at timestamptz not null default now());
create table food_categories (id uuid primary key default gen_random_uuid(), category_name text not null unique, description text, created_at timestamptz not null default now());
create table food_items (id uuid primary key default gen_random_uuid(), name text not null, description text, price numeric(10,2) not null check (price > 0), image_url text, category_id uuid not null references food_categories, availability boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table restaurant_tables (id uuid primary key default gen_random_uuid(), table_number int not null unique check (table_number > 0), seating_capacity int not null check (seating_capacity > 0), table_type text not null default 'standard', is_active boolean not null default true, created_at timestamptz not null default now());
create table table_bookings (id uuid primary key default gen_random_uuid(), booking_reference text not null unique default 'DF-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)), customer_id uuid not null references profiles, table_id uuid not null references restaurant_tables on delete restrict, booking_date date not null, session_type text not null check (session_type in ('lunch','dinner')), start_time time not null, end_time time not null, guest_count int not null check (guest_count > 0), amount_paid numeric(10,2) not null default 0, booking_status text not null default 'pending' check (booking_status in ('pending','confirmed','completed','cancelled','expired')), payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded','partially_refunded')), hold_expires_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (end_time = start_time + interval '30 minutes'),
  check (booking_status <> 'confirmed' or (payment_status = 'paid' and amount_paid >= 200)),
  exclude using gist (table_id with =, tsrange(booking_date + start_time, booking_date + end_time) with &&) where (booking_status in ('pending','confirmed','completed')));
create table food_orders (id uuid primary key default gen_random_uuid(), order_reference text not null unique default 'OR-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)), customer_id uuid not null references profiles, booking_id uuid references table_bookings, subtotal numeric(10,2) not null, tax_amount numeric(10,2) not null, total_amount numeric(10,2) not null, payment_status text not null default 'pending', order_status text not null default 'pending' check (order_status in ('pending','confirmed','preparing','ready','served','cancelled')), created_at timestamptz not null default now());
create table food_order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references food_orders on delete cascade, food_item_id uuid references food_items on delete set null, food_name text not null, quantity int not null check (quantity > 0), unit_price numeric(10,2) not null, total_price numeric(10,2) not null);
create table payments (id uuid primary key default gen_random_uuid(), customer_id uuid not null references profiles, booking_id uuid references table_bookings, order_id uuid references food_orders, razorpay_order_id text not null unique, razorpay_payment_id text unique, amount numeric(10,2) not null check (amount > 0), currency text not null default 'INR', payment_status text not null default 'pending', created_at timestamptz not null default now(), check (num_nonnulls(booking_id, order_id) = 1));
create table refunds (id uuid primary key default gen_random_uuid(), payment_id uuid not null unique references payments, booking_id uuid unique references table_bookings, refund_amount numeric(10,2) not null check (refund_amount >= 0), razorpay_refund_id text unique, refund_status text not null default 'pending' check (refund_status in ('not_applicable','pending','processing','completed','failed')), reason text, created_at timestamptz not null default now());
create table notifications (id uuid primary key default gen_random_uuid(), customer_id uuid not null references profiles, title text not null, message text not null, notification_type text not null, is_read boolean not null default false, created_at timestamptz not null default now());
create table restaurant_settings (id uuid primary key default gen_random_uuid(), restaurant_name text not null default 'DineFlow', timezone text not null default 'Asia/Kolkata', lunch_start time not null default '12:30', lunch_end time not null default '15:30', dinner_start time not null default '19:30', dinner_end time not null default '22:30', slot_duration_minutes int not null default 30 check (slot_duration_minutes = 30), minimum_booking_payment numeric(10,2) not null default 200 check (minimum_booking_payment >= 200), hold_minutes int not null default 10, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create index on table_bookings (customer_id);
create index on table_bookings (booking_date, table_id);
create index on food_orders (customer_id);
create index on food_order_items (order_id);
create index on payments (customer_id);
create index on notifications (customer_id, is_read);
create index on food_items (category_id);

insert into restaurant_settings default values;
insert into restaurant_tables (table_number, seating_capacity, table_type)
select n, case when n <= 8 then 2 when n <= 16 then 4 else 6 end, case when n > 16 then 'family' else 'standard' end from generate_series(1,20) n;
insert into food_categories (category_name) select unnest(array['Starters','Main Course','Biryani','Chinese','South Indian','North Indian','Desserts','Beverages','Fast Food','Special Items']);

-- Role is never taken from signup data.
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, phone) values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Admin rights apply only after the temporary password is changed.
create function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where id = auth.uid() and not must_change_password)
$$;

-- Atomic slot hold; called by Edge Functions only.
create function create_booking_hold(p_customer uuid, p_table uuid, p_date date, p_start time, p_guests int)
returns table_bookings language plpgsql security definer set search_path = public as $$
declare s restaurant_settings; v_session text; b table_bookings;
begin
  select * into s from restaurant_settings limit 1;
  if p_start >= s.lunch_start and p_start + interval '30 min' <= s.lunch_end and mod(extract(epoch from p_start - s.lunch_start)::int, 1800) = 0 then v_session := 'lunch';
  elsif p_start >= s.dinner_start and p_start + interval '30 min' <= s.dinner_end and mod(extract(epoch from p_start - s.dinner_start)::int, 1800) = 0 then v_session := 'dinner';
  else raise exception 'Invalid time slot'; end if;
  if p_date + p_start <= now() at time zone 'Asia/Kolkata' then raise exception 'Slot is in the past'; end if;
  if not exists (select 1 from restaurant_tables where id = p_table and is_active and seating_capacity >= p_guests) then raise exception 'Table unavailable or too small'; end if;
  update table_bookings set booking_status = 'expired', updated_at = now() where table_id = p_table and booking_status = 'pending' and hold_expires_at < now();
  insert into table_bookings (customer_id, table_id, booking_date, session_type, start_time, end_time, guest_count, hold_expires_at)
  values (p_customer, p_table, p_date, v_session, p_start, p_start + interval '30 min', p_guests, now() + make_interval(mins => s.hold_minutes)) returning * into b;
  return b;
end $$;
revoke execute on function create_booking_hold from public, anon, authenticated;
grant execute on function create_booking_hold to service_role;

-- Row Level Security
do $$ declare t text; begin
  foreach t in array array['profiles','admin_users','food_categories','food_items','restaurant_tables','table_bookings','food_orders','food_order_items','payments','refunds','notifications','restaurant_settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
  foreach t in array array['food_categories','food_items','restaurant_tables','restaurant_settings'] loop
    execute format('grant select on %I to anon', t);
    execute format('grant insert, update, delete on %I to authenticated', t);
    execute format('create policy public_read on %I for select using (true)', t);
    execute format('create policy admin_write on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
  foreach t in array array['table_bookings','food_orders','payments','notifications'] loop
    execute format('create policy own_or_admin on %I for select to authenticated using (customer_id = auth.uid() or is_admin())', t);
  end loop;
end $$;
create policy read_profile on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy edit_profile on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant update (full_name, phone) on profiles to authenticated;
create policy read_self on admin_users for select to authenticated using (id = auth.uid());
create policy read_items on food_order_items for select to authenticated using (is_admin() or exists (select 1 from food_orders o where o.id = order_id and o.customer_id = auth.uid()));
create policy read_refunds on refunds for select to authenticated using (is_admin() or exists (select 1 from payments p where p.id = payment_id and p.customer_id = auth.uid()));
grant update (is_read) on notifications to authenticated;
create policy mark_read on notifications for update to authenticated using (customer_id = auth.uid()) with check (customer_id = auth.uid());

insert into storage.buckets (id, name, public) values ('food-images','food-images',true) on conflict do nothing;
create policy admin_images on storage.objects for all to authenticated using (bucket_id = 'food-images' and is_admin()) with check (bucket_id = 'food-images' and is_admin());
