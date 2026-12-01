import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock3, MessageCircle, Save } from "lucide-react";
import { Button } from "@/components/button";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatCurrency } from "@/lib/format";

export const metadata = { title: "Booking status" };
export const dynamic = "force-dynamic";

type PaymentRecord = { provider: string; status: string };
type BookingRecord = {
  reference: string;
  status: string;
  total_inr: number;
  hold_expires_at: string | null;
  payments: PaymentRecord[];
};

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const { reference: queryReference } = await searchParams;
  if (!queryReference?.trim()) notFound();

  const reference = queryReference.trim();
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return <main className="pt-28"><section className="mx-auto max-w-2xl px-5 pb-24 text-center">
      <p className="eyebrow text-clay">Booking status</p>
      <h1 className="mt-4 font-display text-4xl">We could not verify this reference.</h1>
      <p className="mt-5 text-sm leading-7 text-ink/60">Please contact GoMadlers before attempting another payment. Share reference <strong>{reference}</strong>.</p>
      <Link href="/contact" className="mt-8 inline-flex rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white">Contact the team</Link>
    </section></main>;
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("reference,status,total_inr,hold_expires_at,payments(provider,status)")
    .eq("reference", reference)
    .maybeSingle();

  if (error || !data) notFound();

  const booking = data as unknown as BookingRecord;
  const paymentCaptured = booking.payments?.some((payment) => payment.provider === "razorpay" && payment.status === "captured") ?? false;
  const confirmed = booking.status === "confirmed" && paymentCaptured;
  const holdActive = booking.status === "pending" && booking.hold_expires_at && new Date(booking.hold_expires_at).getTime() > Date.now();

  return <main className="pt-28"><section className="mx-auto max-w-2xl px-5 pb-24 text-center lg:px-8">
    <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-saffron/20 text-forest">{confirmed ? <Check className="h-9 w-9" /> : <Clock3 className="h-9 w-9" />}</div>
    <p className="eyebrow mt-8 text-clay">{confirmed ? "Payment verified" : "Booking status"}</p>
    <h1 className="mt-4 font-display text-5xl tracking-[-.05em]">{confirmed ? "You're confirmed." : holdActive ? "Seat hold created." : "This hold has expired."}</h1>
    <p className="mx-auto mt-5 max-w-md text-base leading-7 text-ink/60">
      {confirmed
        ? "Your Razorpay test payment has been captured and the booking is confirmed. This is a test transaction, not a live customer charge."
        : holdActive
          ? "Your seats are held for up to 10 minutes. Payment has not been verified, so the booking is not confirmed yet."
          : "This seat hold is no longer active. Start a new booking to check the latest availability."}
    </p>
    <div className="mt-9 rounded-[1.75rem] bg-forest p-7 text-white"><p className="eyebrow text-white/50">Booking reference</p><p className="mt-3 text-3xl font-semibold tracking-[.08em]">{booking.reference}</p><p className="mt-3 text-sm text-white/65">Amount: {formatCurrency(booking.total_inr)}</p></div>
    <div className="mt-6 grid gap-3 text-left sm:grid-cols-2"><div className="rounded-2xl bg-white p-4"><MessageCircle className="h-4 w-4 text-forest" /><p className="mt-5 text-sm font-semibold">Need help?</p><p className="mt-1 text-xs leading-5 text-ink/50">Our team can answer questions about your booking.</p></div><div className="rounded-2xl bg-white p-4"><Save className="h-4 w-4 text-forest" /><p className="mt-5 text-sm font-semibold">Save this reference</p><p className="mt-1 text-xs leading-5 text-ink/50">Keep it handy if you contact support.</p></div></div>
    <div className="mt-9 flex flex-wrap justify-center gap-3"><Button href="/trips">Explore more trips</Button><Link href="/contact" className="inline-flex items-center rounded-full border border-ink/15 px-5 py-3 text-sm font-semibold hover:border-forest hover:text-forest">Contact the team</Link></div>
  </section></main>;
}
