-- Customer dashboard: faster "my orders" / "my bookings" lookups.
-- Security is unchanged and already in place from 0001_init.sql:
--   * food_orders, table_bookings, payments, notifications: SELECT only where customer_id = auth.uid() (or is_admin())
--   * food_order_items, refunds: SELECT only through the owner's order / payment
--   * profiles: a customer can read and update only their own row, and only full_name and phone
--   * customers have no INSERT/UPDATE/DELETE on orders or bookings; they go through RPCs
--     (place_*, cancel_my_booking) which use auth.uid(), never a client-supplied user id.
create index if not exists food_orders_customer_created_idx on food_orders (customer_id, created_at desc);
create index if not exists table_bookings_customer_date_idx on table_bookings (customer_id, booking_date desc, start_time desc);
