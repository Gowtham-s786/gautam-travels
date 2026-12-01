import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAdminSupabase } from "@/lib/admin";
import { AdminTripsManager } from "@/components/admin-trips-manager";
import { AdminDeparturesManager } from "@/components/admin-departures-manager";

export const metadata = { title: "Manage experiences and departures" };
export const dynamic = "force-dynamic";

export default async function AdminTripsPage() {
  const supabase = await getAdminSupabase();
  const [tripResult, departureResult] = supabase
    ? await Promise.all([
        supabase.from("trips").select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published,starting_price_inr").order("title"),
        supabase.from("departures").select("id,trip_id,starts_on,ends_on,price_inr,seats_total,seats_booked,is_active,trips(title,slug),pickup_points(id,name,pickup_time)").order("starts_on"),
      ])
    : [{ data: [] }, { data: [] }];

  const trips = tripResult.data ?? [];
  const departures = departureResult.data ?? [];
  const publishedTrips = trips.filter((trip) => trip.published);

  return <main className="min-h-screen bg-[#eef0ea] pt-24"><section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
    <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Overview</Link>
    <div className="mt-8 rounded-[2rem] bg-ink p-8 text-white md:p-12"><p className="eyebrow text-saffron">GoMadlers / Admin · Experiences</p><h1 className="mt-5 font-display text-5xl tracking-[-.05em]">Manage trips and departures.</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">Update experience content and starting prices. Publish confirmed departure dates, final prices, seat capacity and pickup points when your operations team has approved them.</p></div>
    <AdminTripsManager initialTrips={trips} />
    <div className="mt-14 border-t border-ink/10 pt-12"><p className="eyebrow text-clay">Operations</p><h2 className="mt-3 font-display text-4xl tracking-[-.04em]">Calendar and pickup logistics</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-ink/55">Add actual future dates and departure-specific pickup points. Past dates are rejected using Bengaluru time, and a departure with existing bookings cannot be deactivated from this panel.</p><AdminDeparturesManager initialTrips={publishedTrips.map((trip) => ({ id: trip.id, slug: trip.slug, title: trip.title }))} initialDepartures={departures} /></div>
  </section></main>;
}
