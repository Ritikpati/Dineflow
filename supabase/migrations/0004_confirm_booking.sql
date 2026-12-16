create function confirm_booking(p_order text, p_payment text) returns text
language plpgsql security definer set search_path = public as $$
declare pay payments; ref text;
begin
  select * into pay from payments where razorpay_order_id = p_order for update;
  if not found then raise exception 'Unknown order'; end if;
  if pay.payment_status = 'paid' then
    select booking_reference into ref from table_bookings where id = pay.booking_id; return ref;
  end if;
  update table_bookings set booking_status = 'confirmed', payment_status = 'paid', amount_paid = pay.amount, updated_at = now()
    where id = pay.booking_id and booking_status in ('pending','expired') returning booking_reference into ref;
  if ref is null then raise exception 'Booking cannot be confirmed'; end if;
  update payments set payment_status = 'paid', razorpay_payment_id = p_payment where id = pay.id;
  insert into notifications (customer_id, title, message, notification_type) values (pay.customer_id, 'Booking confirmed', 'Your booking ' || ref || ' is confirmed.', 'booking');
  return ref;
end $$;
revoke execute on function confirm_booking from public, anon, authenticated;
grant execute on function confirm_booking to service_role;
