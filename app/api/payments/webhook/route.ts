import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isRazorpayTestConfigured, razorpayRequest, verifyWebhookSignature, type RazorpayOrder } from "@/lib/razorpay";

type CapturedPaymentEvent = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
  };
};

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const eventId = request.headers.get("x-razorpay-event-id") || "";

  if (!isRazorpayTestConfigured()) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }
  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody) as CapturedPaymentEvent;
    const entity = event.payload?.payment?.entity;

    if (event.event === "payment.failed") {
      if (!entity?.order_id || entity.status !== "failed") {
        return NextResponse.json({ error: "Malformed failed payment event." }, { status: 400 });
      }
      const supabase = createSupabaseAdminClient();
      if (!supabase) return NextResponse.json({ error: "Secure booking service is not configured." }, { status: 503 });
      const { error } = await supabase.from("payments")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("provider", "razorpay")
        .eq("provider_order_id", entity.order_id)
        .in("status", ["created", "authorized"]);
      if (error) return NextResponse.json({ error: "Unable to record failed payment." }, { status: 503 });
      return NextResponse.json({ received: true });
    }

    if (event.event !== "payment.captured") {
      return NextResponse.json({ received: true, ignored: true });
    }
    if (!entity?.id || !entity.order_id || !Number.isInteger(entity.amount) || entity.currency !== "INR" || entity.status !== "captured") {
      return NextResponse.json({ error: "Malformed captured payment event." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    if (!supabase) return NextResponse.json({ error: "Secure booking service is not configured." }, { status: 503 });

    const [order, paymentAttempt] = await Promise.all([
      razorpayRequest<RazorpayOrder>("orders/" + encodeURIComponent(entity.order_id)),
      supabase.from("payments")
        .select("id,booking_id,provider_order_id,amount_inr,status")
        .eq("provider_order_id", entity.order_id)
        .maybeSingle(),
    ]);

    if (paymentAttempt.error || !paymentAttempt.data) {
      return NextResponse.json({ error: "Payment order was not found." }, { status: 404 });
    }

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("id,reference,total_inr")
      .eq("id", paymentAttempt.data.booking_id)
      .maybeSingle();

    if (bookingError || !booking ||
        order.status !== "paid" ||
        order.notes?.booking_id !== booking.id ||
        order.notes?.booking_reference !== booking.reference ||
        entity.amount !== booking.total_inr * 100 ||
        paymentAttempt.data.amount_inr !== booking.total_inr) {
      return NextResponse.json({ error: "Webhook does not match the booking record." }, { status: 400 });
    }

    const { error: confirmError } = await supabase.rpc("confirm_booking_payment", {
      p_booking_id: booking.id,
      p_provider: "razorpay",
      p_provider_order_id: entity.order_id,
      p_provider_payment_id: entity.id,
      p_webhook_event_id: eventId || ("webhook_" + entity.id),
      p_amount_inr: booking.total_inr,
    });

    if (confirmError) return NextResponse.json({ error: "Unable to reconcile captured payment." }, { status: 503 });
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 503 });
  }
}
