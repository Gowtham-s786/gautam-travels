import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAdminSupabase } from "@/lib/admin";
import { formatCurrency, formatDate } from "@/lib/format";

export const metadata = { title: "Manage bookings" };
export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const supabase = await getAdminSupabase();
  const { data } = supabase
    ? await supabase.from("bookings").select("reference,customer_name,customer_email,traveller_count,total_inr,status,created_at,departures(starts_on,trips(title))").order("created_at", { ascending: false }).limit(100)
    : { data: [] };
  const rows = data ?? [];

  return <main className="min-h-screen bg-[#eef0ea] pt-24"><section className="mx-auto max-w-6xl px-5 pb-20 lg:px-8">
    <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Overview</Link>
    <div className="mt-8 rounded-[2rem] bg-ink p-8 text-white md:p-12"><p className="eyebrow text-saffron">GoMadlers / Admin · Bookings</p><h1 className="mt-5 font-display text-5xl tracking-[-.05em]">Customer reservations.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-white/60">Review customer details, trip dates and payment-backed booking status. Refunds and cancellations are handled separately; never mark a payment as refunded without reconciling the provider.</p></div>
    <div className="mt-8 overflow-hidden rounded-[1.75rem] bg-white">
      <div className="hidden grid-cols-[1.2fr_1fr_.7fr_.6fr] gap-4 border-b border-ink/10 px-6 py-4 text-[10px] font-bold uppercase tracking-[.15em] text-ink/45 md:grid"><span>Booking</span><span>Trip</span><span>Created</span><span>Status</span></div>
      {rows.length ? rows.map((booking) => <div key={booking.reference} className="grid gap-3 border-b border-ink/10 px-6 py-5 last:border-0 md:grid-cols-[1.2fr_1fr_.7fr_.6fr] md:items-center md:gap-4">
        <div><p className="font-semibold">{booking.reference}</p><p className="mt-1 text-xs text-ink/50">{booking.customer_name} · {booking.customer_email} · {booking.traveller_count} travellers</p></div>
        <div className="text-sm text-ink/65">{tripTitle(booking.departures)}</div>
        <div className="text-sm text-ink/55">{formatDate(String(booking.created_at).slice(0, 10))}</div>
        <div className="flex items-center justify-between md:block"><span className="rounded-full bg-sand px-3 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-clay">{booking.status}</span><span className="ml-3 text-sm font-semibold text-forest">{formatCurrency(booking.total_inr)}</span></div>
      </div>) : <div className="p-8 text-sm text-ink/55">No customer bookings are recorded yet.</div>}
    </div>
  </section></main>;
}

function tripTitle(value: unknown) {
  if (Array.isArray(value)) return String(value[0]?.title ?? "Trip");
  if (value && typeof value === "object" && "title" in value) return String(value.title);
  return "Trip";
}
