-- Lets the customer's screen update live when a payment is confirmed.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'food_orders') then
    alter publication supabase_realtime add table food_orders;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'table_bookings') then
    alter publication supabase_realtime add table table_bookings;
  end if;
end $$;

-- To confirm a payment after checking your bank app (customer sees "Payment successful"):
--   update payments set payment_status = 'paid' where upi_reference = '<12-digit UTR>';
insert into admin_users (id, username, must_change_password)
select id, 'ritik', false from profiles where email = 'addmin';

update profiles set role = 'admin' where email = 'admin';