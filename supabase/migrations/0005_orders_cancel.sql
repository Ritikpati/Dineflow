create function confirm_order(p_order text, p_payment text) returns text
language plpgsql security definer set search_path = public as $$
declare pay payments; ref text;
begin
  select * into pay from payments where razorpay_order_id = p_order for update;
  if not found or pay.order_id is null then raise exception 'Unknown order'; end if;
  if pay.payment_status <> 'paid' then
    update food_orders set payment_status = 'paid', order_status = 'confirmed' where id = pay.order_id;
    update payments set payment_status = 'paid', razorpay_payment_id = p_payment where id = pay.id;
  end if;
  select order_reference into ref from food_orders where id = pay.order_id;
  return ref;
end $$;

create function cancel_booking(p_customer uuid, p_booking uuid) returns refunds
language plpgsql security definer set search_path = public as $$
declare b table_bookings; pay payments; r refunds; amt numeric;
begin
  select * into b from table_bookings where id = p_booking and customer_id = p_customer for update;
  if not found or b.booking_status <> 'confirmed' then raise exception 'This booking cannot be cancelled'; end if;
  if b.booking_date + b.start_time <= now() at time zone 'Asia/Kolkata' then raise exception 'This booking has already started'; end if;
  amt := case when (b.booking_date + b.start_time) - (now() at time zone 'Asia/Kolkata') >= interval '2 hours' then 200 else 100 end;
  select * into pay from payments where booking_id = b.id and payment_status = 'paid' limit 1;
  if not found then raise exception 'Payment not found'; end if;
  update table_bookings set booking_status = 'cancelled', updated_at = now() where id = b.id;
  insert into refunds (payment_id, booking_id, refund_amount, reason) values (pay.id, b.id, least(amt, pay.amount), 'Customer cancellation') returning * into r;
  return r;
end $$;
revoke execute on function confirm_order, cancel_booking from public, anon, authenticated;
grant execute on function confirm_order, cancel_booking to service_role;
