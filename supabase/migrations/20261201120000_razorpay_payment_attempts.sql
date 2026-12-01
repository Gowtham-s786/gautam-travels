-- GoMadlers: keep at most one open Razorpay attempt per booking.
create unique index if not exists payments_one_open_attempt_per_booking
  on public.payments (booking_id)
  where status in ('created', 'authorized');

create or replace function public.confirm_booking_payment(
  p_booking_id uuid,
  p_provider text,
  p_provider_order_id text,
  p_provider_payment_id text,
  p_webhook_event_id text,
  p_amount_inr integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_existing public.payments;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'booking not found';
  end if;

  if p_amount_inr <> v_booking.total_inr then
    raise exception 'payment amount mismatch';
  end if;

  select * into v_existing
  from public.payments
  where provider_order_id = p_provider_order_id
     or provider_payment_id = p_provider_payment_id
     or (p_webhook_event_id is not null and webhook_event_id = p_webhook_event_id)
  order by created_at desc
  limit 1
  for update;

  if found then
    if v_existing.booking_id <> p_booking_id
       or v_existing.amount_inr <> p_amount_inr
       or v_existing.provider <> p_provider
       or (v_existing.provider_order_id is not null and v_existing.provider_order_id <> p_provider_order_id)
       or (v_existing.provider_payment_id is not null and v_existing.provider_payment_id <> p_provider_payment_id) then
      raise exception 'payment event mismatch';
    end if;

    if v_existing.status = 'captured' then
      if v_booking.status <> 'confirmed' then
        raise exception 'captured payment has an unconfirmed booking; reconciliation required';
      end if;
      return jsonb_build_object(
        'reference', v_booking.reference,
        'status', v_booking.status,
        'paymentStatus', v_existing.status
      );
    end if;

    if v_existing.status not in ('created', 'authorized') then
      raise exception 'payment attempt is not capturable';
    end if;
  elsif v_booking.status = 'confirmed' then
    raise exception 'booking already confirmed';
  end if;

  if v_booking.status <> 'pending'
     or v_booking.hold_expires_at is null
     or v_booking.hold_expires_at <= now() then
    raise exception 'booking hold expired';
  end if;

  if v_existing.id is not null then
    update public.payments
    set provider_order_id = p_provider_order_id,
        provider_payment_id = p_provider_payment_id,
        webhook_event_id = coalesce(webhook_event_id, p_webhook_event_id),
        status = 'captured',
        updated_at = now()
    where id = v_existing.id
    returning * into v_existing;
  else
    insert into public.payments (
      booking_id, provider, provider_order_id, provider_payment_id,
      amount_inr, status, webhook_event_id
    )
    values (
      p_booking_id, p_provider, p_provider_order_id, p_provider_payment_id,
      p_amount_inr, 'captured', p_webhook_event_id
    )
    returning * into v_existing;
  end if;

  update public.bookings
  set status = 'confirmed', updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

  update public.departures
  set seats_booked = seats_booked + v_booking.traveller_count
  where id = v_booking.departure_id;

  if v_booking.coupon_id is not null then
    insert into public.coupon_usages (coupon_id, booking_id, customer_id, customer_email)
    values (v_booking.coupon_id, v_booking.id, v_booking.customer_id, v_booking.customer_email)
    on conflict (coupon_id, booking_id) do nothing;
  end if;

  return jsonb_build_object(
    'reference', v_booking.reference,
    'status', v_booking.status,
    'paymentStatus', 'captured'
  );
end;
$$;

revoke all on function public.confirm_booking_payment(uuid, text, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.confirm_booking_payment(uuid, text, text, text, text, integer)
  to service_role;
