
CREATE OR REPLACE FUNCTION public.get_departure_availability(p_trip_slug text DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  trip_id uuid,
  trip_slug text,
  starts_on date,
  ends_on date,
  price_inr integer,
  seats_total integer,
  seats_booked integer,
  seats_available integer,
  is_active boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  select d.id, d.trip_id, t.slug, d.starts_on, d.ends_on, d.price_inr,
    d.seats_total, d.seats_booked,
    greatest(d.seats_total - d.seats_booked - coalesce(sum(b.traveller_count) filter (
      where b.status = 'pending' and b.hold_expires_at > now()
    ), 0)::integer, 0) as seats_available,
    d.is_active
  from public.departures d
  join public.trips t on t.id = d.trip_id
  left join public.bookings b on b.departure_id = d.id
  where t.published and d.is_active
    and d.starts_on >= (now() at time zone 'Asia/Kolkata')::date
    and (p_trip_slug is null or t.slug = p_trip_slug)
  group by d.id, d.trip_id, t.slug
  order by d.starts_on;
$$;
REVOKE ALL ON FUNCTION public.get_departure_availability(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_departure_availability(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_booking_hold(
  p_departure_id uuid,
  p_travellers integer,
  p_pickup_point text,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_coupon_code text DEFAULT NULL,
  p_customer_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
declare
  v_departure public.departures;
  v_coupon public.coupons;
  v_pickup_id uuid;
  v_customer_id uuid := p_customer_id;
  v_subtotal integer;
  v_discount integer := 0;
  v_available integer;
  v_used integer;
  v_customer_used integer;
  v_booking public.bookings;
begin
  if p_travellers < 1 or p_travellers > 12 then raise exception 'traveller count must be between 1 and 12'; end if;
  if char_length(trim(p_customer_name)) < 2 or char_length(trim(p_customer_name)) > 80 then raise exception 'invalid customer name'; end if;
  if char_length(trim(p_customer_email)) > 254 or position('@' in p_customer_email) < 2 then raise exception 'invalid customer email'; end if;
  if char_length(trim(p_customer_phone)) < 10 or char_length(trim(p_customer_phone)) > 16 then raise exception 'invalid customer phone'; end if;

  select d.* into v_departure from public.departures d
    join public.trips t on t.id = d.trip_id
    where d.id = p_departure_id and d.is_active and t.published and d.starts_on >= (now() at time zone 'Asia/Kolkata')::date
    for update of d;
  if not found then raise exception 'departure unavailable'; end if;

  update public.bookings set status = 'cancelled', updated_at = now()
    where departure_id = p_departure_id and status = 'pending' and hold_expires_at <= now();
  select pp.id into v_pickup_id from public.pickup_points pp
    where pp.departure_id = p_departure_id and pp.name = trim(p_pickup_point);
  if v_pickup_id is null then raise exception 'pickup point unavailable'; end if;

  select v_departure.seats_total - v_departure.seats_booked - coalesce(sum(b.traveller_count), 0)::integer
    into v_available from public.bookings b
    where b.departure_id = p_departure_id and b.status = 'pending' and b.hold_expires_at > now();
  if v_available < p_travellers then raise exception 'not enough seats'; end if;
  v_subtotal := v_departure.price_inr * p_travellers;

  if nullif(trim(p_coupon_code), '') is not null then
    select c.* into v_coupon from public.coupons c
      where upper(c.code) = upper(trim(p_coupon_code)) and c.is_active
        and (c.starts_at is null or c.starts_at <= now())
        and (c.expires_at is null or c.expires_at > now())
        and (c.trip_id is null or c.trip_id = v_departure.trip_id)
      for update;
    if not found then raise exception 'coupon invalid or expired'; end if;
    if v_subtotal < v_coupon.minimum_booking_inr then raise exception 'coupon minimum not met'; end if;
    select count(*)::integer into v_used from public.coupon_usages u where u.coupon_id = v_coupon.id;
    select v_used + count(*)::integer into v_used from public.bookings b
      where b.coupon_id = v_coupon.id and b.status = 'pending' and b.hold_expires_at > now();
    if v_coupon.usage_limit is not null and v_used >= v_coupon.usage_limit then raise exception 'coupon usage limit reached'; end if;
    select count(*)::integer into v_customer_used from public.coupon_usages u
      where u.coupon_id = v_coupon.id and lower(u.customer_email) = lower(trim(p_customer_email));
    select v_customer_used + count(*)::integer into v_customer_used from public.bookings b
      where b.coupon_id = v_coupon.id and lower(b.customer_email) = lower(trim(p_customer_email))
        and b.status = 'pending' and b.hold_expires_at > now();
    if v_customer_used >= v_coupon.per_customer_limit then raise exception 'coupon customer limit reached'; end if;
    v_discount := case when v_coupon.discount_type = 'percentage'
      then round(v_subtotal * v_coupon.discount_value / 100.0)::integer
      else v_coupon.discount_value end;
    if v_coupon.maximum_discount_inr is not null then v_discount := least(v_discount, v_coupon.maximum_discount_inr); end if;
    v_discount := least(v_discount, v_subtotal);
  end if;

  insert into public.bookings (
    departure_id, customer_id, customer_name, customer_email, customer_phone,
    pickup_point_id, traveller_count, coupon_id, subtotal_inr, discount_inr,
    total_inr, status, hold_expires_at
  ) values (
    p_departure_id, v_customer_id, trim(p_customer_name), lower(trim(p_customer_email)), trim(p_customer_phone),
    v_pickup_id, p_travellers, v_coupon.id, v_subtotal, v_discount,
    v_subtotal - v_discount, 'pending', now() + interval '10 minutes'
  ) returning * into v_booking;

  return jsonb_build_object(
    'id', v_booking.id, 'reference', v_booking.reference, 'status', v_booking.status,
    'subtotal', v_booking.subtotal_inr, 'discount', v_booking.discount_inr,
    'total', v_booking.total_inr, 'holdExpiresAt', v_booking.hold_expires_at
  );
end;
$$;

REVOKE ALL ON FUNCTION public.create_booking_hold(uuid, integer, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_booking_hold(uuid, integer, text, text, text, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking_hold(uuid, integer, text, text, text, text, text, uuid) TO service_role;


ALTER TABLE public.bookings
  ALTER COLUMN reference SET DEFAULT (
    'GM-' || to_char(now(), 'YYYY') || '-' ||
    upper(substr(encode(extensions.gen_random_bytes(6), 'hex'), 1, 10))
  );

UPDATE public.departures d
SET is_active = false
FROM public.trips t
WHERE d.trip_id = t.id
  AND t.slug IN ('gokarna-blue-hour', 'hampi-afterglow', 'kudremukh-greenline', 'munnar-mist-trail');

UPDATE public.trips
SET published = false
WHERE slug IN ('gokarna-blue-hour', 'hampi-afterglow', 'kudremukh-greenline', 'munnar-mist-trail');

UPDATE public.coupons SET is_active = false WHERE upper(code) = 'GOFURTHER';
