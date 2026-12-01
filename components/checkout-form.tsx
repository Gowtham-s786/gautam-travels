"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, LockKeyhole, Minus, Plus, Tag } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { Trip } from "@/lib/types";

type PaymentResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  notes: { booking_reference: string };
  theme: { color: string };
  handler: (response: PaymentResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

type ActiveHold = {
  id: string;
  reference: string;
  customer: { name: string; email: string; phone: string };
};

async function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm({ trip, departureId }: { trip: Trip; departureId?: string }) {
  const selected = trip.departures.find((d) => d.id === departureId) ?? (departureId ? undefined : trip.departures[0]);
  const [count, setCount] = useState(1);
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [discount, setDiscount] = useState(0);
  const [pickupPoint, setPickupPoint] = useState("");
  const [activeHold, setActiveHold] = useState<ActiveHold | null>(null);
  const [needsReconciliation, setNeedsReconciliation] = useState(false);

  if (!selected) {
    return <main className="pt-28"><section className="mx-auto max-w-3xl px-5 pb-24">
      <h1 className="font-display text-4xl">This departure is no longer available.</h1>
      <p className="mt-4 text-sm leading-6 text-ink/60">Please return to the trip page and select an available date.</p>
      <Link className="mt-6 inline-flex rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white" href={"/trips/" + trip.slug}>Back to trip</Link>
    </section></main>;
  }

  const pickupPoints = trip.pickupPointsByDeparture?.[selected.id] ?? trip.pickupPoints;
  const subtotal = selected.price * count;
  const total = subtotal - discount;

  const applyCoupon = async () => {
    setCouponMessage("");
    setError("");
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripSlug: trip.slug, departureId: selected.id, travellerCount: count, couponCode: coupon }),
      });
      const result = await response.json();
      if (!response.ok || !result.valid) {
        setDiscount(0);
        setCouponMessage(result.message || result.error || "That coupon is not available.");
        return;
      }
      setDiscount(result.discount);
      setCouponMessage("Coupon applied · You save " + formatCurrency(result.discount));
    } catch {
      setCouponMessage("Coupon validation is temporarily unavailable.");
      setDiscount(0);
    }
  };

  const startPayment = async (hold: ActiveHold) => {
    setSubmitting(true);
    setError("");
    setNeedsReconciliation(false);

    try {
      const orderResponse = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: hold.id, customerEmail: hold.customer.email }),
      });
      const order = await orderResponse.json();
      if (!orderResponse.ok) {
        setError((order.error || "Razorpay Test Mode is not ready.") + " Your seat hold reference is " + hold.reference + ".");
        setSubmitting(false);
        return;
      }

      const ready = await loadRazorpay();
      if (!ready || !window.Razorpay) {
        setError("Razorpay Checkout could not load. Your 10-minute seat hold is still active; retry using the same reference.");
        setSubmitting(false);
        return;
      }

      let paymentCallbackReceived = false;
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "GoMadlers Tribe",
        description: trip.title,
        order_id: order.orderId,
        prefill: {
          name: hold.customer.name,
          email: hold.customer.email,
          contact: hold.customer.phone,
        },
        notes: { booking_reference: hold.reference },
        theme: { color: "#245443" },
        handler: async (payment) => {
          paymentCallbackReceived = true;
          try {
            const verifyResponse = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bookingId: hold.id,
                orderId: payment.razorpay_order_id,
                paymentId: payment.razorpay_payment_id,
                signature: payment.razorpay_signature,
              }),
            });
            const verified = await verifyResponse.json();
            if (!verifyResponse.ok) {
              if (verifyResponse.status >= 500) {
                setNeedsReconciliation(true);
                setError("Payment was submitted but the server could not finish confirmation. Do not pay again. Contact GoMadlers with reference " + hold.reference + ".");
              } else {
                setNeedsReconciliation(true);
                setError((verified.error || "Payment verification failed.") + " Do not pay again until the status is checked.");
              }
              setSubmitting(false);
              return;
            }
            window.location.assign("/confirmation?reference=" + encodeURIComponent(verified.reference));
          } catch {
            setNeedsReconciliation(true);
            setError("Payment status could not be confirmed. Do not pay again. Contact GoMadlers with reference " + hold.reference + ".");
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            if (!paymentCallbackReceived) {
              setError("Checkout was closed. Your seat hold remains active for up to 10 minutes.");
            }
            setSubmitting(false);
          },
        },
      });

      checkout.open();
    } catch {
      setError("Unable to start Razorpay Test Checkout. Your seat hold reference is " + hold.reference + ".");
      setSubmitting(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (activeHold) return;
    if (pickupPoints.length === 0 || !pickupPoint) {
      setError("Pickup points have not been configured for this departure yet.");
      return;
    }

    setSubmitting(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const customer = {
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      phone: String(form.get("phone") || ""),
    };

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripSlug: trip.slug,
          departureId: selected.id,
          travellerCount: count,
          pickupPoint: pickupPoint,
          coupon: discount ? coupon : undefined,
          customer,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "We could not create the booking. Please try again.");
        setSubmitting(false);
        return;
      }

      const hold: ActiveHold = { id: data.id, reference: data.reference, customer };
      setActiveHold(hold);
      await startPayment(hold);
    } catch {
      setError("Unable to reach the booking service. Please try again.");
      setSubmitting(false);
    }
  };

  return <main className="pt-28"><section className="mx-auto max-w-6xl px-5 pb-24 lg:px-8">
    <Link href={"/trips/" + trip.slug} className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Back to trip</Link>
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
      <div><p className="eyebrow text-clay">Almost there</p><h1 className="mt-4 font-display text-5xl tracking-[-.05em]">Book your <em className="font-normal text-forest">escape.</em></h1>
        <div className="mt-8 flex items-center gap-4 rounded-2xl bg-sand/50 p-4"><img src={trip.image} alt="" className="h-16 w-20 rounded-xl object-cover" /><div><p className="font-semibold">{trip.title}</p><p className="mt-1 text-sm text-ink/55">{formatDate(selected.date)} · {trip.destination}</p></div></div>
        {activeHold && <div className="mt-6 rounded-2xl border border-forest/20 bg-white p-5">
          <p className="text-sm font-semibold text-forest">Your 10-minute seat hold is active</p>
          <p className="mt-2 text-xs text-ink/60">Reference: <strong>{activeHold.reference}</strong></p>
          {needsReconciliation
            ? <p className="mt-3 text-sm leading-6 text-clay">Payment status needs manual reconciliation. Do not submit another payment.</p>
            : <button type="button" disabled={submitting} onClick={() => startPayment(activeHold)} className="mt-4 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Retry test checkout</button>}
          <Link href={"/confirmation?reference=" + encodeURIComponent(activeHold.reference)} className="mt-4 block text-xs font-semibold text-forest underline">View seat-hold status</Link>
        </div>}
        <form onSubmit={submit} className="mt-8 space-y-7 rounded-[1.75rem] bg-white p-6 shadow-sm md:p-8">
          <div><h2 className="text-lg font-semibold">Your details</h2><p className="mt-1 text-sm text-ink/50">We use these to manage your seat hold and trip updates.</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-semibold">Full name<input required name="name" disabled={Boolean(activeHold)} className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="Your name" /></label>
              <label className="text-sm font-semibold">Email address<input required type="email" name="email" disabled={Boolean(activeHold)} className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="you@email.com" /></label>
              <label className="text-sm font-semibold">Mobile number<input required name="phone" disabled={Boolean(activeHold)} className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="+91 98765 43210" /></label>
              <label className="text-sm font-semibold">Pickup point<select required name="pickupPoint" value={pickupPoint} onChange={(event) => setPickupPoint(event.target.value)} disabled={Boolean(activeHold)} className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest"><option value="">Select a pickup point</option>{pickupPoints.map((point) => <option key={point} value={point}>{point}</option>)}</select></label>
            </div>
            {pickupPoints.length === 0 && <p className="mt-3 text-xs text-clay">Pickup points have not been set for this departure. Booking is disabled until the team adds them.</p>}
          </div>
          <div className="border-t border-ink/10 pt-7"><div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold">Travellers</h2><p className="mt-1 text-sm text-ink/50">How many seats should we hold?</p></div><div className="flex items-center gap-4 rounded-full border border-ink/15 p-1"><button type="button" disabled={Boolean(activeHold)} onClick={() => setCount(Math.max(1, count - 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-sand disabled:opacity-40" aria-label="Remove traveller"><Minus className="h-4 w-4" /></button><span className="w-4 text-center text-sm font-semibold">{count}</span><button type="button" disabled={Boolean(activeHold)} onClick={() => setCount(Math.min(12, count + 1))} className="grid h-8 w-8 place-items-center rounded-full hover:bg-sand disabled:opacity-40" aria-label="Add traveller"><Plus className="h-4 w-4" /></button></div></div></div>
          <div className="border-t border-ink/10 pt-7"><div className="flex items-center gap-2 text-sm font-semibold"><LockKeyhole className="h-4 w-4 text-forest" />Secure Razorpay test checkout</div><p className="mt-2 text-xs leading-5 text-ink/50">A 10-minute seat hold is created before payment. Only Razorpay test credentials are accepted by this preview. Your booking is confirmed only after server-side payment verification.</p></div>
          {error && <p role="alert" className="rounded-xl bg-clay/10 p-3 text-sm text-clay">{error}</p>}
          <button disabled={submitting || Boolean(activeHold) || pickupPoints.length === 0} type="submit" className="w-full rounded-full bg-forest px-5 py-4 text-sm font-semibold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50">{submitting ? "Preparing secure checkout…" : "Create seat hold and continue to test payment · " + formatCurrency(total)}</button>
        </form>
      </div>
      <aside className="h-fit rounded-[1.75rem] bg-forest p-6 text-white lg:sticky lg:top-8"><p className="eyebrow text-white/50">Your booking</p>
        <div className="mt-7 space-y-5 border-b border-white/15 pb-6 text-sm"><div className="flex justify-between gap-4"><span className="text-white/60">{formatCurrency(selected.price)} × {count} {count === 1 ? "traveller" : "travellers"}</span><span>{formatCurrency(subtotal)}</span></div><div className="flex justify-between gap-4"><span className="text-white/60">Pickup</span><span>{pickupPoint || "Select at checkout"}</span></div></div>
        <div className="mt-5 flex gap-2"><div className="relative flex-1"><Tag className="absolute left-3 top-3 h-4 w-4 text-white/45" /><input value={coupon} onChange={(event) => setCoupon(event.target.value)} disabled={Boolean(activeHold)} placeholder="Coupon code" className="w-full rounded-xl border border-white/15 bg-white/10 py-3 pl-10 pr-3 text-sm outline-none placeholder:text-white/40 focus:border-saffron disabled:opacity-40" /></div><button type="button" disabled={Boolean(activeHold) || !coupon.trim()} onClick={applyCoupon} className="rounded-xl bg-white/10 px-4 text-sm font-semibold hover:bg-white/20 disabled:opacity-40">Apply</button></div>
        {couponMessage && <p className="mt-2 text-xs text-saffron">{couponMessage}</p>}
        <div className="mt-7 flex items-end justify-between"><span className="text-sm text-white/60">Total</span><span className="text-3xl font-semibold">{formatCurrency(total)}</span></div><div className="mt-5 flex gap-2 text-xs text-white/50"><Check className="h-4 w-4 text-saffron" /> Test payment only · No live charge</div>
      </aside>
    </div>
  </section></main>;
}
