import { NextResponse } from "next/server";
import { bookingSchema } from "@/lib/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = bookingSchema.safeParse({ ...payload, travellerCount: Number(payload.travellerCount) });
    if (!parsed.success) return NextResponse.json({ error: "Please complete all booking details." }, { status: 400 });

    const userClient = await createSupabaseServerClient();
    const adminClient = createSupabaseAdminClient();
    if (!userClient || !adminClient) {
      return NextResponse.json({ error: "Secure booking service is not configured. Please contact the GoMadlers team." }, { status: 503 });
    }

    const { data: claims } = await userClient.auth.getClaims();
    const customerId = typeof claims?.claims?.sub === "string" ? claims.claims.sub : null;

    const { data, error } = await adminClient.rpc("create_booking_hold", {
      p_departure_id: parsed.data.departureId,
      p_travellers: parsed.data.travellerCount,
      p_pickup_point: parsed.data.pickupPoint,
      p_customer_name: parsed.data.customer.name,
      p_customer_email: parsed.data.customer.email,
      p_customer_phone: parsed.data.customer.phone,
      p_coupon_code: parsed.data.coupon ?? null,
      p_customer_id: customerId,
    });

    if (error) {
      const status = /not enough seats|unavailable|expired|limit|minimum/i.test(error.message) ? 409 : 503;
      return NextResponse.json({
        error: status === 409
          ? "That departure or coupon is no longer available. Please refresh and try again."
          : "We could not reach the secure booking service. No booking has been confirmed.",
      }, { status });
    }

    return NextResponse.json({ ...data, mode: "supabase_hold" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create booking. No payment has been taken." }, { status: 500 });
  }
}
