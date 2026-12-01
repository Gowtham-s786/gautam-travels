import { CheckoutForm } from "@/components/checkout-form";
import { getTripBySlug } from "@/lib/trips";
import { notFound } from "next/navigation";

export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ trip?: string; departure?: string }> }) {
  const query = await searchParams;
  const trip = await getTripBySlug(query.trip || "");
  if (!trip || !query.departure || !trip.departures.some((departure) => departure.id === query.departure && departure.status !== "sold-out" )) notFound();
  return <CheckoutForm trip={trip} departureId={query.departure} />;
}
