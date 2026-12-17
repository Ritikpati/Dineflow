alter table payments rename column razorpay_payment_id to upi_reference;
alter table payments alter column razorpay_order_id set default 'UPI-' || gen_random_uuid();

create function place_upi_booking(p_table uuid, p_date date, p_start time, p_guests int, p_utr text) returns text
language plpgsql security definer set search_path = public as $$
declare b table_bookings;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_active) then raise exception 'Please log in'; end if;
  if p_utr is null or p_utr !~ '^\d{12}$' then raise exception 'Enter the 12-digit UPI reference number'; end if;
  if (select count(*) from table_bookings where customer_id = auth.uid() and booking_status = 'pending') >= 2 then raise exception 'You already have bookings waiting for approval'; end if;
  b := create_booking_hold(auth.uid(), p_table, p_date, p_start, p_guests);
  update table_bookings set hold_expires_at = null where id = b.id;
  insert into payments (customer_id, booking_id, amount, upi_reference) values (auth.uid(), b.id, 200, p_utr);
  return b.booking_reference;
end $$;

create function place_upi_order(p_items jsonb, p_utr text) returns text
language plpgsql security definer set search_path = public as $$
declare o food_orders; sub numeric; n int;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_active) then raise exception 'Please log in'; end if;
  if p_utr is null or p_utr !~ '^\d{12}$' then raise exception 'Enter the 12-digit UPI reference number'; end if;
  select count(*), sum(f.price * i.value::int) into n, sub from jsonb_each_text(p_items) i join food_items f on f.id = i.key::uuid and f.availability and i.value::int between 1 and 50;
  if n = 0 or n <> (select count(*) from jsonb_object_keys(p_items)) then raise exception 'A dish in your cart is not available'; end if;
  insert into food_orders (customer_id, subtotal, tax_amount, total_amount) values (auth.uid(), sub, round(sub * 0.05, 2), sub + round(sub * 0.05, 2)) returning * into o;
  insert into food_order_items (order_id, food_item_id, food_name, quantity, unit_price, total_price)
    select o.id, f.id, f.name, i.value::int, f.price, f.price * i.value::int from jsonb_each_text(p_items) i join food_items f on f.id = i.key::uuid;
  insert into payments (customer_id, order_id, amount, upi_reference) values (auth.uid(), o.id, o.total_amount, p_utr);
  return o.order_reference;
end $$;

create function cancel_my_booking(p_booking uuid) returns numeric
language sql security definer set search_path = public as $$
  select (cancel_booking(auth.uid(), p_booking)).refund_amount
$$;
revoke execute on function place_upi_booking, place_upi_order, cancel_my_booking from public, anon;
grant execute on function place_upi_booking, place_upi_order, cancel_my_booking to authenticated;

-- You change a payment to paid or failed; the booking or order follows.
create function apply_payment() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.payment_status = 'paid' and old.payment_status = 'pending' then
    update table_bookings set booking_status = 'confirmed', payment_status = 'paid', amount_paid = new.amount where id = new.booking_id and booking_status = 'pending';
    update food_orders set payment_status = 'paid', order_status = 'confirmed' where id = new.order_id;
  elsif new.payment_status = 'failed' and old.payment_status = 'pending' then
    update table_bookings set booking_status = 'expired', payment_status = 'failed' where id = new.booking_id and booking_status = 'pending';
    update food_orders set payment_status = 'failed', order_status = 'cancelled' where id = new.order_id;
  end if;
  return new;
end $$;
create trigger payment_checked after update of payment_status on payments for each row execute function apply_payment();

create or replace function available_tables(p_date date, p_start time)
returns setof restaurant_tables language sql stable security definer set search_path = public as $$
  select t.* from restaurant_tables t
  where t.is_active and p_date + p_start > now() at time zone 'Asia/Kolkata'
    and not exists (select 1 from table_bookings b where b.table_id = t.id and b.booking_date = p_date and b.start_time = p_start
      and (b.booking_status in ('confirmed','completed') or (b.booking_status = 'pending' and (b.hold_expires_at is null or b.hold_expires_at > now()))))
  order by t.table_number
$$;
