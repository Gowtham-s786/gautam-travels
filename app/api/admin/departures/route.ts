import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase } from "@/lib/admin";

const createSchema = z.object({
  tripId: z.string().uuid(),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  priceInr: z.coerce.number().int().min(1).max(1000000),
  seatsTotal: z.coerce.number().int().min(1).max(500),
  pickupPoints: z.array(z.string().trim().min(2).max(80)).min(1).max(30),
});

function indiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function GET() {
  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const { data, error } = await supabase.from("departures")
    .select("id,trip_id,starts_on,ends_on,price_inr,seats_total,seats_booked,is_active,trips(title,slug),pickup_points(id,name,pickup_time)")
    .order("starts_on", { ascending: true })
    .limit(150);
  if (error) return NextResponse.json({ error: "Unable to load departures." }, { status: 503 });
  return NextResponse.json({ departures: data ?? [] });
}

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid trip, date range, price, seat capacity and at least one pickup point." }, { status: 400 });

  const value = parsed.data;
  if (value.startsOn < indiaDate()) {
    return NextResponse.json({ error: "Departure dates must be today or later in Bengaluru time." }, { status: 400 });
  }
  if (value.endsOn < value.startsOn) {
    return NextResponse.json({ error: "Return date cannot be before the departure date." }, { status: 400 });
  }

  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const { data: trip, error: tripError } = await supabase.from("trips")
    .select("id")
    .eq("id", value.tripId)
    .eq("published", true)
    .maybeSingle();
  if (tripError || !trip) return NextResponse.json({ error: "Select a published experience before adding a departure." }, { status: 400 });

  const { data: departure, error: departureError } = await supabase.from("departures").insert({
    trip_id: value.tripId,
    starts_on: value.startsOn,
    ends_on: value.endsOn,
    price_inr: value.priceInr,
    seats_total: value.seatsTotal,
    seats_booked: 0,
    is_active: true,
  }).select("id,trip_id,starts_on,ends_on,price_inr,seats_total,seats_booked,is_active").single();

  if (departureError || !departure) {
    return NextResponse.json({ error: "Unable to create this departure. The trip may already have a departure on that date." }, { status: 400 });
  }

  const pickupRows = [...new Set(value.pickupPoints.map((point) => point.trim()).filter(Boolean))]
    .map((name, index) => ({ departure_id: departure.id, name, sort_order: index }));

  const { data: pickups, error: pickupError } = await supabase.from("pickup_points")
    .insert(pickupRows)
    .select("id,name,pickup_time");

  if (pickupError) {
    await supabase.from("departures").update({ is_active: false }).eq("id", departure.id);
    return NextResponse.json({ error: "Departure was created but pickup points could not be saved. It has been disabled; check the pickup list and retry." }, { status: 503 });
  }

  return NextResponse.json({ departure: { ...departure, pickup_points: pickups ?? [], trips: { title: "Experience" } } }, { status: 201 });
}

export async function PATCH(request: Request) {
  const schema = z.object({ departureId: z.string().uuid(), action: z.literal("deactivate") });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid departure update." }, { status: 400 });

  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const { count, error: bookingError } = await supabase.from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("departure_id", parsed.data.departureId)
    .in("status", ["pending", "confirmed"]);
  if (bookingError) return NextResponse.json({ error: "Unable to check existing bookings. Departure was not changed." }, { status: 503 });
  if ((count ?? 0) > 0) {
    return NextResponse.json({ error: "This departure has pending or confirmed bookings. Contact the travellers before deactivating it." }, { status: 409 });
  }

  const { error } = await supabase.from("departures")
    .update({ is_active: false })
    .eq("id", parsed.data.departureId);
  if (error) return NextResponse.json({ error: "Unable to deactivate this departure." }, { status: 400 });
  return NextResponse.json({ success: true });
}
