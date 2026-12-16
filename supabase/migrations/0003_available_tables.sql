create function available_tables(p_date date, p_start time)
returns setof restaurant_tables language sql stable security definer set search_path = public as $$
  select t.* from restaurant_tables t
  where t.is_active and p_date + p_start > now() at time zone 'Asia/Kolkata'
    and not exists (select 1 from table_bookings b where b.table_id = t.id and b.booking_date = p_date and b.start_time = p_start
      and (b.booking_status in ('confirmed','completed') or (b.booking_status = 'pending' and b.hold_expires_at > now())))
  order by t.table_number
$$;
revoke execute on function available_tables from public, anon;
grant execute on function available_tables to authenticated;
