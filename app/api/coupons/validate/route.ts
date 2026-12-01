import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  tripSlug: z.string().min(1),
  departureId: z.string().min(1),
  travellerCount: z.number().int().min(1).max(12),
  couponCode: z.string().min(1).max(24),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter a coupon code and traveller count." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "Coupon validation is unavailable until booking services are configured." }, { status: 503 });

    const { data, error } = await supabase.rpc("validate_booking_coupon", {
      p_departure_id: parsed.data.departureId,
      p_travellers: parsed.data.travellerCount,
      p_coupon_code: parsed.data.couponCode,
    });
    if (error) return NextResponse.json({ error: "Coupon validation is temporarily unavailable." }, { status: 503 });

    const result = data as { valid: boolean; discount_inr?: number; message?: string };
    return NextResponse.json({
      valid: result.valid,
      discount: result.discount_inr ?? 0,
      message: result.message,
    });
  } catch {
    return NextResponse.json({ error: "Coupon validation failed." }, { status: 500 });
  }
}
