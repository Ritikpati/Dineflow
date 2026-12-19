-- Food orders can only be placed during lunch and dinner service.
-- A trigger on food_orders covers every way of ordering (cart UPI, cash on delivery, "Order now" at a table),
-- so the rule cannot be bypassed from the browser. Times come from restaurant_settings (default 12:30-15:30 and 19:30-22:30 IST).
-- Only INSERT is checked: the admin can still update order status at any time.
create or replace function enforce_order_hours() returns trigger
language plpgsql security definer set search_path = public as $$
declare s restaurant_settings; t time; fmt text := 'FMHH12:MI AM';
begin
  select * into s from restaurant_settings limit 1;
  if not found then return new; end if;
  t := (now() at time zone s.timezone)::time;
  if (t >= s.lunch_start and t < s.lunch_end) or (t >= s.dinner_start and t < s.dinner_end) then return new; end if;
  raise exception 'Food orders are open only during lunch (% to %) and dinner (% to %).',
    to_char(s.lunch_start, fmt), to_char(s.lunch_end, fmt), to_char(s.dinner_start, fmt), to_char(s.dinner_end, fmt);
end $$;

drop trigger if exists food_orders_order_hours on food_orders;
create trigger food_orders_order_hours before insert on food_orders
  for each row execute function enforce_order_hours();
