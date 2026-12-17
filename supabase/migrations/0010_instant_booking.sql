-- Table bookings are confirmed the moment the customer clicks "I have paid".
-- The UTR is still saved so you can check it later; payments.verified marks the ones you checked.
alter table payments add column if not exists verified boolean not null default false;

create or replace function place_upi_booking(p_table uuid, p_date date, p_start time, p_guests int, p_utr text) returns text
language plpgsql security definer set search_path = public as $$
declare b table_bookings;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_active) then raise exception 'Please log in'; end if;
  if p_utr is null or p_utr !~ '^\d{12}$' then raise exception 'Enter the 12-digit UPI reference number'; end if;
  -- limit for unchecked upcoming bookings per customer (change 3 as you like)
  if (select count(*) from payments p join table_bookings tb on tb.id = p.booking_id
      where p.customer_id = auth.uid() and not p.verified and tb.booking_status = 'confirmed'
        and tb.booking_date + tb.start_time > now() at time zone 'Asia/Kolkata') >= 3 then
    raise exception 'You have 3 bookings waiting to be checked. Please try again later.';
  end if;
  b := create_booking_hold(auth.uid(), p_table, p_date, p_start, p_guests);
  update table_bookings set hold_expires_at = null, booking_status = 'confirmed', payment_status = 'paid', amount_paid = 200, updated_at = now() where id = b.id;
  insert into payments (customer_id, booking_id, amount, upi_reference, payment_status) values (auth.uid(), b.id, 200, p_utr, 'paid');
  return b.booking_reference;
end $$;

-- Handy checks for you:
--   unchecked bookings:  select b.booking_reference, p.upi_reference, b.booking_date, b.start_time from payments p join table_bookings b on b.id = p.booking_id where not p.verified;
--   mark one as checked: update payments set verified = true where upi_reference = '<UTR>';
--   fake payment:        update table_bookings set booking_status = 'cancelled' where booking_reference = '<REF>';
