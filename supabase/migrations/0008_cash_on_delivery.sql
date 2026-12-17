alter table food_orders add column payment_method text not null default 'upi' check (payment_method in ('upi','cod')), add column delivery_address text;

create function place_cod_order(p_items jsonb, p_address text) returns text
language plpgsql security definer set search_path = public as $$
declare o food_orders; sub numeric; n int;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_active) then raise exception 'Please log in'; end if;
  if length(trim(coalesce(p_address, ''))) < 10 then raise exception 'Enter your full delivery address'; end if;
  if (select count(*) from food_orders where customer_id = auth.uid() and payment_method = 'cod' and payment_status = 'pending' and order_status <> 'cancelled') >= 2 then raise exception 'You already have unpaid cash orders'; end if;
  select count(*), sum(f.price * i.value::int) into n, sub from jsonb_each_text(p_items) i join food_items f on f.id = i.key::uuid and f.availability and i.value::int between 1 and 50;
  if n = 0 or n <> (select count(*) from jsonb_object_keys(p_items)) then raise exception 'A dish in your cart is not available'; end if;
  insert into food_orders (customer_id, subtotal, tax_amount, total_amount, payment_method, delivery_address) values (auth.uid(), sub, round(sub * 0.05, 2), sub + round(sub * 0.05, 2), 'cod', trim(p_address)) returning * into o;
  insert into food_order_items (order_id, food_item_id, food_name, quantity, unit_price, total_price)
    select o.id, f.id, f.name, i.value::int, f.price, f.price * i.value::int from jsonb_each_text(p_items) i join food_items f on f.id = i.key::uuid;
  return o.order_reference;
end $$;
revoke execute on function place_cod_order from public, anon;
grant execute on function place_cod_order to authenticated;
