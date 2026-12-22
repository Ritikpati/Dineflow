-- Ratings: one per dish per served order
create table if not exists ratings (
  order_id uuid not null references food_orders on delete cascade,
  food_item_id uuid not null references food_items on delete cascade,
  customer_id uuid not null default auth.uid() references profiles on delete cascade,
  stars int not null check (stars between 1 and 5),
  primary key (order_id, food_item_id));
alter table ratings enable row level security;
revoke all on ratings from anon, authenticated;
grant select, insert on ratings to authenticated;
create policy ratings_read on ratings for select to authenticated using (customer_id = auth.uid() or is_admin());
create policy ratings_add on ratings for insert to authenticated with check (customer_id = auth.uid() and exists (
  select 1 from food_orders o join food_order_items i on i.order_id = o.id
  where o.id = ratings.order_id and i.food_item_id = ratings.food_item_id and o.customer_id = auth.uid() and o.order_status = 'served'));

-- Coupons: each customer can use each code once
create table if not exists coupons (code text primary key, percent int not null check (percent between 1 and 90), active boolean not null default true);
create table if not exists coupon_claims (customer_id uuid primary key references profiles on delete cascade, code text not null references coupons);
alter table coupons enable row level security;
alter table coupon_claims enable row level security;
revoke all on coupons, coupon_claims from anon, authenticated;
insert into coupons values ('SAVE20', 20) on conflict do nothing;
alter table food_orders add column if not exists coupon_code text, add column if not exists discount numeric(10,2) not null default 0;

-- Claim a code (null just returns the current one). Returns the percent off.
create or replace function claim_coupon(p_code text default null) returns int
language plpgsql security definer set search_path = public as $$
declare c coupons;
begin
  select * into c from coupons where active and code = coalesce(upper(trim(p_code)), (select code from coupon_claims where customer_id = auth.uid()));
  if not found or exists (select 1 from food_orders where customer_id = auth.uid() and coupon_code = c.code and order_status <> 'cancelled') then
    if p_code is null then return 0; end if;
    raise exception 'This code is not valid or already used';
  end if;
  insert into coupon_claims values (auth.uid(), c.code) on conflict (customer_id) do update set code = excluded.code;
  return c.percent;
end $$;
revoke execute on function claim_coupon from public, anon;
grant execute on function claim_coupon to authenticated;

-- Apply the claimed coupon on the server, whichever function creates the order
create or replace function apply_coupon() returns trigger
language plpgsql security definer set search_path = public as $$
declare c coupons;
begin
  if coalesce(is_admin(), false) then return new; end if;
  select co.* into c from coupon_claims cc join coupons co on co.code = cc.code and co.active where cc.customer_id = new.customer_id;
  if not found then return new; end if;
  delete from coupon_claims where customer_id = new.customer_id;
  if exists (select 1 from food_orders where customer_id = new.customer_id and coupon_code = c.code and order_status <> 'cancelled') then return new; end if;
  new.coupon_code := c.code;
  new.discount := round(new.subtotal * c.percent / 100, 2);
  new.subtotal := new.subtotal - new.discount;
  new.tax_amount := round(new.subtotal * 0.05, 2);
  new.total_amount := new.subtotal + new.tax_amount;
  return new;
end $$;
drop trigger if exists food_orders_coupon on food_orders;
create trigger food_orders_coupon before insert on food_orders for each row execute function apply_coupon();
notify pgrst, 'reload schema';
