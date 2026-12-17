-- Food orders are confirmed the moment the customer clicks "I have paid".
-- The UTR is still saved so you can check it later; payments.verified marks the ones you checked.
alter table payments add column if not exists verified boolean not null default false;

create or replace function place_upi_order(p_items jsonb, p_utr text) returns text
language plpgsql security definer set search_path = public as $$
declare o food_orders; sub numeric; n int;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_active) then raise exception 'Please log in'; end if;
  if p_utr is null or p_utr !~ '^\d{12}$' then raise exception 'Enter the 12-digit UPI reference number'; end if;
  -- limit for unchecked orders per customer in the last 24 hours (change 5 as you like)
  if (select count(*) from payments p where p.customer_id = auth.uid() and p.order_id is not null and not p.verified
        and p.created_at > now() - interval '1 day') >= 5 then
    raise exception 'You have 5 orders waiting to be checked. Please try again later.';
  end if;
  select count(*), sum(f.price * i.value::int) into n, sub from jsonb_each_text(p_items) i join food_items f on f.id = i.key::uuid and f.availability and i.value::int between 1 and 50;
  if n = 0 or n <> (select count(*) from jsonb_object_keys(p_items)) then raise exception 'A dish in your cart is not available'; end if;
  insert into food_orders (customer_id, subtotal, tax_amount, total_amount, payment_status, order_status)
    values (auth.uid(), sub, round(sub * 0.05, 2), sub + round(sub * 0.05, 2), 'paid', 'confirmed') returning * into o;
  insert into food_order_items (order_id, food_item_id, food_name, quantity, unit_price, total_price)
    select o.id, f.id, f.name, i.value::int, f.price, f.price * i.value::int from jsonb_each_text(p_items) i join food_items f on f.id = i.key::uuid;
  insert into payments (customer_id, order_id, amount, upi_reference, payment_status) values (auth.uid(), o.id, o.total_amount, p_utr, 'paid');
  return o.order_reference;
end $$;

-- Handy checks for you:
--   unchecked orders:  select o.order_reference, o.total_amount, p.upi_reference from payments p join food_orders o on o.id = p.order_id where not p.verified;
--   mark one as checked: update payments set verified = true where upi_reference = '<UTR>';
--   fake payment:        update food_orders set order_status = 'cancelled', payment_status = 'failed' where order_reference = '<REF>';
