import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isRazorpayTestConfigured, razorpayRequest, type RazorpayOrder } from "@/lib/razorpay";

const schema = z.object({
  bookingId: z.string().uuid(),
  customerEmail: z.string().trim().email().max(254),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid booking details." }, { status: 400 });

    if (!isRazorpayTestConfigured()) {
      return NextResponse.json({ error: "Razorpay Test Mode is not configured on this preview." }, { status: 503 });
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) return NextResponse.json({ error: "Secure booking service is not configured." }, { status: 503 });

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("id,reference,customer_email,total_inr,status,hold_expires_at")
      .eq("id", parsed.data.bookingId)
      .maybeSingle();

    if (bookingError || !booking) return NextResponse.json({ error: "Booking was not found." }, { status: 404 });
    if (booking.customer_email.toLowerCase() !== parsed.data.customerEmail.toLowerCase()) {
      return NextResponse.json({ error: "Booking details could not be verified." }, { status: 403 });
    }
    if (booking.status !== "pending" || !booking.hold_expires_at || new Date(booking.hold_expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "Your 10-minute seat hold has expired. Please start again." }, { status: 409 });
    }
    if (!Number.isInteger(booking.total_inr) || booking.total_inr < 1) {
      return NextResponse.json({ error: "The booking amount is invalid." }, { status: 400 });
    }

    const now = Date.now();
    const { data: openPayment } = await supabase
      .from("payments")
      .select("id,provider_order_id,amount_inr,created_at,status")
      .eq("booking_id", booking.id)
      .eq("provider", "razorpay")
      .in("status", ["created", "authorized"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (openPayment?.status === "authorized") {
      return NextResponse.json({ error: "A payment is already authorised for this booking. Please wait while its status is reconciled; do not start another payment." }, { status: 409 });
    }

    if (openPayment?.provider_order_id) {
      let existingOrder: RazorpayOrder;
      try {
        existingOrder = await razorpayRequest<RazorpayOrder>("orders/" + encodeURIComponent(openPayment.provider_order_id));
      } catch {
        return NextResponse.json({ error: "We could not check the existing Razorpay order. Please wait and do not retry payment yet." }, { status: 503 });
      }
      if (existingOrder.status === "paid") {
        return NextResponse.json({ error: "Razorpay reports this order as paid. Booking confirmation is being reconciled; do not pay again." }, { status: 409 });
      }
      if (now - new Date(openPayment.created_at).getTime() < 8 * 60 * 1000) {
        return NextResponse.json({
          keyId: process.env.RAZORPAY_KEY_ID,
          orderId: openPayment.provider_order_id,
          amount: openPayment.amount_inr * 100,
          currency: "INR",
          reference: booking.reference,
          mode: "test",
        });
      }
    }

    if (openPayment) {
      await supabase.from("payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", openPayment.id);
    }

    const { data: paymentAttempt, error: attemptError } = await supabase
      .from("payments")
      .insert({
        booking_id: booking.id,
        provider: "razorpay",
        amount_inr: booking.total_inr,
        status: "created",
      })
      .select("id")
      .single();

    if (attemptError || !paymentAttempt) {
      return NextResponse.json({ error: "A payment attempt is already being prepared. Please retry in a few seconds." }, { status: 409 });
    }

    let order: RazorpayOrder;
    try {
      order = await razorpayRequest<RazorpayOrder>("orders", {
        method: "POST",
        body: {
          amount: booking.total_inr * 100,
          currency: "INR",
          receipt: booking.reference.slice(0, 40),
          notes: {
            booking_id: booking.id,
            booking_reference: booking.reference,
            environment: "test",
          },
        },
      });
    } catch {
      await supabase.from("payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", paymentAttempt.id);
      return NextResponse.json({ error: "Razorpay could not create a test order. Please try again." }, { status: 502 });
    }

    const { error: updateError } = await supabase
      .from("payments")
      .update({ provider_order_id: order.id, updated_at: new Date().toISOString() })
      .eq("id", paymentAttempt.id);

    if (updateError) {
      await supabase.from("payments").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", paymentAttempt.id);
      return NextResponse.json({ error: "We could not prepare the payment securely. Please try again." }, { status: 503 });
    }

    return NextResponse.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      reference: booking.reference,
      mode: "test",
    });
  } catch {
    return NextResponse.json({ error: "Unable to start test checkout." }, { status: 500 });
  }
}
