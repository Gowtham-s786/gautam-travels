import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isRazorpayTestConfigured, razorpayRequest, verifyCheckoutSignature, type RazorpayOrder, type RazorpayPayment } from "@/lib/razorpay";

const schema = z.object({
  bookingId: z.string().uuid(),
  orderId: z.string().min(5).max(80),
  paymentId: z.string().min(5).max(80),
  signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid payment verification details." }, { status: 400 });

    if (!isRazorpayTestConfigured()) {
      return NextResponse.json({ error: "Razorpay Test Mode is not configured." }, { status: 503 });
    }
    if (!verifyCheckoutSignature(parsed.data.orderId, parsed.data.paymentId, parsed.data.signature)) {
      return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) return NextResponse.json({ error: "Secure booking service is not configured." }, { status: 503 });

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("id,reference,total_inr,status,hold_expires_at")
      .eq("id", parsed.data.bookingId)
      .maybeSingle();
    if (bookingError || !booking) return NextResponse.json({ error: "Booking was not found." }, { status: 404 });

    const { data: paymentAttempt, error: attemptError } = await supabase
      .from("payments")
      .select("id,booking_id,provider_order_id,amount_inr,status")
      .eq("provider_order_id", parsed.data.orderId)
      .eq("booking_id", booking.id)
      .maybeSingle();
    if (attemptError || !paymentAttempt || paymentAttempt.amount_inr !== booking.total_inr) {
      return NextResponse.json({ error: "Payment order does not match this booking." }, { status: 400 });
    }

    const [order, payment] = await Promise.all([
      razorpayRequest<RazorpayOrder>("orders/" + encodeURIComponent(parsed.data.orderId)),
      razorpayRequest<RazorpayPayment>("payments/" + encodeURIComponent(parsed.data.paymentId)),
    ]);

    if (order.notes?.booking_id !== booking.id || order.notes?.booking_reference !== booking.reference ||
        payment.order_id !== order.id || payment.currency !== "INR" || payment.amount !== booking.total_inr * 100) {
      return NextResponse.json({ error: "Razorpay payment details do not match this booking." }, { status: 400 });
    }

    if (order.status !== "paid" || payment.status !== "captured") {
      return NextResponse.json({
        error: payment.status === "authorized"
          ? "Payment is authorised but not captured yet. Your booking is not confirmed."
          : "Payment and order are not both marked paid/captured. Your booking is not confirmed.",
        paymentStatus: payment.status,
      }, { status: 409 });
    }

    const { data: confirmation, error: confirmError } = await supabase.rpc("confirm_booking_payment", {
      p_booking_id: booking.id,
      p_provider: "razorpay",
      p_provider_order_id: order.id,
      p_provider_payment_id: payment.id,
      p_webhook_event_id: "checkout_" + payment.id,
      p_amount_inr: booking.total_inr,
    });

    if (confirmError) {
      return NextResponse.json({ error: "Payment was captured but booking confirmation needs reconciliation. Contact GoMadlers with reference " + booking.reference + "." }, { status: 503 });
    }

    return NextResponse.json({
      success: true,
      reference: booking.reference,
      bookingStatus: (confirmation as { status?: string } | null)?.status ?? "confirmed",
      paymentStatus: "captured",
      mode: "test",
    });
  } catch {
    return NextResponse.json({ error: "Payment verification could not be completed. Please contact GoMadlers before retrying payment." }, { status: 502 });
  }
}
