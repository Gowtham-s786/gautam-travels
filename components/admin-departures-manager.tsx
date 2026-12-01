"use client";

import { FormEvent, useState } from "react";
import { CalendarPlus, Loader2, MapPin, Power } from "lucide-react";

type TripChoice = { id: string; slug: string; title: string };
type Departure = {
  id: string;
  trip_id: string;
  starts_on: string;
  ends_on: string;
  price_inr: number;
  seats_total: number;
  seats_booked: number;
  is_active: boolean;
  trips?: { title?: string; slug?: string } | Array<{ title?: string; slug?: string }> | null;
  pickup_points?: Array<{ id?: string; name: string }>;
};

function tripTitle(value: Departure["trips"]) {
  if (Array.isArray(value)) return value[0]?.title ?? "Experience";
  return value?.title ?? "Experience";
}

function money(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export function AdminDeparturesManager({
  initialTrips,
  initialDepartures,
}: {
  initialTrips: TripChoice[];
  initialDepartures: Departure[];
}) {
  const [departures, setDepartures] = useState(initialDepartures);
  const [tripId, setTripId] = useState(initialTrips[0]?.id ?? "");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [price, setPrice] = useState("");
  const [seats, setSeats] = useState("20");
  const [pickups, setPickups] = useState("Tin Factory\nMarathahalli\nSilk Board");
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    const pickupPoints = pickups.split(/[\n,]/).map((name) => name.trim()).filter(Boolean);
    try {
      const response = await fetch("/api/admin/departures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId,
          startsOn,
          endsOn,
          priceInr: Number(price),
          seatsTotal: Number(seats),
          pickupPoints,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Unable to create departure.");
        return;
      }
      const created = result.departure as Departure;
      const selectedTrip = initialTrips.find((trip) => trip.id === tripId);
      const withTitle = { ...created, trips: { title: selectedTrip?.title ?? "Experience" } };
      setDepartures((current) => [...current, withTitle].sort((a, b) => a.starts_on.localeCompare(b.starts_on)));
      setMessage("Departure published. Its dates and pickup points are now available on the customer site.");
      setStartsOn("");
      setEndsOn("");
      setPrice("");
    } catch {
      setError("Unable to reach the departure service.");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (departureId: string) => {
    setUpdating(departureId);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/departures", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ departureId, action: "deactivate" }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Unable to deactivate departure.");
        return;
      }
      setDepartures((current) => current.map((departure) => departure.id === departureId ? { ...departure, is_active: false } : departure));
      setMessage("Departure deactivated. Existing pending or confirmed bookings are never silently cancelled.");
    } catch {
      setError("Unable to reach the departure service.");
    } finally {
      setUpdating("");
    }
  };

  return <div className="mt-8 grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
    <section className="rounded-[1.75rem] bg-white p-6">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-forest/10 text-forest"><CalendarPlus className="h-5 w-5" /></div><div><p className="eyebrow text-clay">Schedule</p><h2 className="mt-1 text-xl font-semibold">Publish a departure</h2></div></div>
      {initialTrips.length === 0 ? <p className="mt-6 rounded-xl bg-cream p-4 text-sm text-ink/55">Publish an experience first, then add its departure dates here.</p> : <form onSubmit={create} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold">Experience<select value={tripId} onChange={(event) => setTripId(event.target.value)} required className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal">{initialTrips.map((trip) => <option key={trip.id} value={trip.id}>{trip.title}</option>)}</select></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Departure date<input type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} min={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })} required className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal" /></label><label className="block text-sm font-semibold">Return date<input type="date" value={endsOn} onChange={(event) => setEndsOn(event.target.value)} min={startsOn || undefined} required className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal" /></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Price per traveller (₹)<input type="number" min="1" max="1000000" step="1" value={price} onChange={(event) => setPrice(event.target.value)} required className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal" /></label><label className="block text-sm font-semibold">Total seats<input type="number" min="1" max="500" step="1" value={seats} onChange={(event) => setSeats(event.target.value)} required className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal" /></label></div>
        <label className="block text-sm font-semibold">Pickup points <span className="font-normal text-ink/45">(one per line or comma-separated)</span><textarea rows={4} value={pickups} onChange={(event) => setPickups(event.target.value)} required className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal" /></label>
        <p className="text-xs leading-5 text-ink/50">Use only confirmed dates, final prices, actual seat capacity and pickup locations. Dates are validated using Bengaluru time.</p>
        {error && <p role="alert" className="rounded-xl bg-clay/10 p-3 text-sm text-clay">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-forest/10 p-3 text-sm text-forest">{message}</p>}
        <button disabled={saving || !tripId} className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}{saving ? "Publishing…" : "Publish departure"}</button>
      </form>}
    </section>
    <section className="rounded-[1.75rem] bg-white p-6">
      <div><p className="eyebrow text-clay">Departure calendar</p><h2 className="mt-2 text-xl font-semibold">Scheduled experiences</h2></div>
      <div className="mt-6 space-y-3">{departures.length ? departures.map((departure) => <article key={departure.id} className="rounded-2xl bg-cream p-4"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><div className="flex items-center gap-2"><h3 className="font-semibold">{tripTitle(departure.trips)}</h3><span className={departure.is_active ? "rounded-full bg-forest/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-forest" : "rounded-full bg-clay/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-clay"}>{departure.is_active ? "Active" : "Inactive"}</span></div><p className="mt-2 text-xs text-ink/55">{departure.starts_on} → {departure.ends_on}</p><p className="mt-1 text-xs text-ink/55">{money(departure.price_inr)} per person · {Math.max(departure.seats_total - departure.seats_booked, 0)} of {departure.seats_total} seats left</p><p className="mt-2 flex items-start gap-1.5 text-xs text-ink/50"><MapPin className="mt-0.5 h-3 w-3 shrink-0" />{(departure.pickup_points ?? []).map((point) => point.name).join(" · ") || "No pickup points"}</p></div>{departure.is_active && <button type="button" onClick={() => deactivate(departure.id)} disabled={Boolean(updating)} className="inline-flex items-center justify-center gap-2 rounded-full border border-clay/20 px-3 py-2 text-xs font-semibold text-clay hover:bg-clay/10 disabled:opacity-50">{updating === departure.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}Deactivate</button>}</div></article>) : <p className="rounded-2xl bg-cream p-5 text-sm text-ink/55">No departures have been created yet.</p>}</div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-clay/10 p-3 text-sm text-clay">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl bg-forest/10 p-3 text-sm text-forest">{message}</p>}
    </section>
  </div>;
}
