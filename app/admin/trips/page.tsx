import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTrips } from "@/lib/trips";
import { AdminTripsManager } from "@/components/admin-trips-manager";

export const metadata = { title: "Manage experiences" };
export const dynamic = "force-dynamic";

export default async function AdminTripsPage() {
  const trips = await getTrips();
  return <main className="min-h-screen bg-[#eef0ea] pt-24"><section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8"><Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Overview</Link><div className="mt-8 rounded-[2rem] bg-ink p-8 text-white md:p-12"><p className="eyebrow text-saffron">GoMadlers / Admin · Experiences</p><h1 className="mt-5 font-display text-5xl tracking-[-.05em]">Manage the routes people remember.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-white/60">Edit core experience copy, cover image and publishing status. Departures, seats and pricing remain in Supabase so bookings stay consistent.</p></div><AdminTripsManager initialTrips={trips} /></section></main>;
}
