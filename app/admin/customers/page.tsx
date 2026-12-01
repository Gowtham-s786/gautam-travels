import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAdminSupabase } from "@/lib/admin";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Manage customers" };
export const dynamic = "force-dynamic";

type TripRelation = { title?: string } | Array<{ title?: string }> | null;
type DepartureRelation = { trips?: TripRelation } | Array<{ trips?: TripRelation }> | null;
type BookingRow = {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  traveller_count: number;
  status: string;
  created_at: string;
  departures?: DepartureRelation;
};

export default async function AdminCustomersPage() {
  const supabase = await getAdminSupabase();
  const { data } = supabase
    ? await supabase.from("bookings").select("customer_name,customer_email,customer_phone,traveller_count,status,created_at,departures(trips(title))").order("created_at", { ascending: false }).limit(500)
    : { data: [] };

  const customers = new Map<string, { name: string; email: string; phone: string; bookings: number; confirmed: number; lastSeen: string; trips: Set<string> }>();
  for (const raw of (data ?? []) as unknown as BookingRow[]) {
    const email = raw.customer_email.trim().toLowerCase();
    if (!email) continue;
    const entry = customers.get(email) ?? {
      name: raw.customer_name,
      email: raw.customer_email,
      phone: raw.customer_phone,
      bookings: 0,
      confirmed: 0,
      lastSeen: raw.created_at,
      trips: new Set<string>(),
    };
    entry.bookings += 1;
    if (raw.status === "confirmed") entry.confirmed += 1;
    if (raw.created_at > entry.lastSeen) entry.lastSeen = raw.created_at;
    const trip = tripName(raw.departures);
    if (trip !== "Trip") entry.trips.add(trip);
    customers.set(email, entry);
  }

  const rows = [...customers.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
  return <main className="min-h-screen bg-[#eef0ea] pt-24"><section className="mx-auto max-w-6xl px-5 pb-20 lg:px-8">
    <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Overview</Link>
    <div className="mt-8 rounded-[2rem] bg-ink p-8 text-white md:p-12"><p className="eyebrow text-saffron">GoMadlers / Admin · Customers</p><h1 className="mt-5 font-display text-5xl tracking-[-.05em]">People in the tribe.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-white/60">A view of customers who have placed a booking. Contact details are shown only inside the authenticated admin workspace.</p></div>
    <div className="mt-8 overflow-hidden rounded-[1.75rem] bg-white">
      <div className="grid grid-cols-2 gap-4 border-b border-ink/10 px-6 py-4 text-[10px] font-bold uppercase tracking-[.15em] text-ink/45 sm:grid-cols-4"><span>{rows.length} customers</span><span>{rows.reduce((sum, row) => sum + row.bookings, 0)} bookings</span><span>{rows.reduce((sum, row) => sum + row.confirmed, 0)} confirmed</span><span>Last 500 bookings</span></div>
      {rows.length ? rows.map((customer) => <div key={customer.email} className="grid gap-3 border-b border-ink/10 px-6 py-5 last:border-0 md:grid-cols-[1.1fr_1.1fr_.8fr_.6fr] md:items-center">
        <div><p className="font-semibold">{customer.name}</p><p className="mt-1 text-xs text-ink/50">{customer.email}</p></div>
        <div className="text-sm text-ink/60">{customer.phone}</div>
        <div className="text-sm text-ink/60">{customer.bookings} bookings · {customer.confirmed} confirmed</div>
        <div className="text-xs text-ink/50">Last booking {formatDate(customer.lastSeen.slice(0, 10))}</div>
        <p className="text-xs text-ink/45 md:col-span-4">{[...customer.trips].join(" · ") || "No trip title recorded"}</p>
      </div>) : <div className="p-8 text-sm text-ink/55">Customer records will appear here after the first booking.</div>}
    </div>
  </section></main>;
}

function tripName(value: DepartureRelation | undefined) {
  const departure = Array.isArray(value) ? value[0] : value;
  const trips = departure?.trips;
  if (Array.isArray(trips)) return trips[0]?.title ?? "Trip";
  return trips?.title ?? "Trip";
}
