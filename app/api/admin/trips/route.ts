import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/admin";
import { tripStore } from "@/lib/store";
import { Trip, TripCategory, Difficulty } from "@/lib/types";

type TripInput = Partial<Pick<Trip, "title" | "destination" | "region" | "category" | "duration" | "difficulty" | "image" | "blurb" | "description">> & { slug?: string; published?: boolean };

function normalize(input: TripInput) {
  const title = String(input.title ?? "").trim();
  const destination = String(input.destination ?? "").trim();
  const slug = String(input.slug ?? `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`).trim();
  if (title.length < 3 || destination.length < 2 || !slug) return null;
  return { ...input, title, destination, slug, category: input.category ?? "Weekend escape", difficulty: input.difficulty ?? "Easy", duration: input.duration ?? "1 day", region: input.region ?? destination, image: input.image ?? "", blurb: input.blurb ?? "A GoMadlers experience worth making time for.", description: input.description ?? "A thoughtfully planned experience with clear logistics and room to explore." };
}

export async function GET() {
  const supabase = await getAdminSupabase();
  if (supabase) {
    const { data, error } = await supabase.from("trips").select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published").order("title");
    if (error) return NextResponse.json({ error: "Unable to load trips." }, { status: 503 });
    return NextResponse.json({ trips: data ?? [], mode: "supabase" });
  }
  return NextResponse.json({ trips: tripStore, mode: "local" });
}

export async function POST(request: Request) {
  const payload = normalize(await request.json() as TripInput);
  if (!payload) return NextResponse.json({ error: "Title, destination and slug are required." }, { status: 400 });
  const supabase = await getAdminSupabase();
  if (supabase) {
    const { data, error } = await supabase.from("trips").insert({ slug: payload.slug, code: payload.slug.slice(0, 2).toUpperCase(), title: payload.title, destination: payload.destination, region: payload.region, category: payload.category, duration_label: payload.duration, nights: 0, difficulty: payload.difficulty, cover_image_url: payload.image || null, short_description: payload.blurb, detailed_description: payload.description, published: payload.published ?? false }).select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published").single();
    if (error) return NextResponse.json({ error: "Unable to create this trip." }, { status: 400 });
    return NextResponse.json({ trip: data, mode: "supabase" }, { status: 201 });
  }
  const trip: Trip = { slug: payload.slug, code: payload.slug.slice(0, 2).toUpperCase(), title: payload.title, destination: payload.destination, region: payload.region ?? payload.destination, category: payload.category as TripCategory, duration: payload.duration ?? "1 day", nights: 0, difficulty: payload.difficulty as Difficulty, price: 0, image: payload.image ?? "", accent: "#245443", description: payload.description ?? "", blurb: payload.blurb ?? "", departures: [], pickupPoints: [], highlights: [], itinerary: [], inclusions: [], exclusions: [], thingsToCarry: [], faq: [] };
  tripStore.push(trip);
  return NextResponse.json({ trip, mode: "local" }, { status: 201 });
}

export async function PATCH(request: Request) {
  const payload = await request.json() as TripInput & { originalSlug?: string };
  const normalized = normalize(payload);
  if (!normalized || !payload.originalSlug) return NextResponse.json({ error: "A valid trip and original slug are required." }, { status: 400 });
  const supabase = await getAdminSupabase();
  if (supabase) {
    const { data, error } = await supabase.from("trips").update({ slug: normalized.slug, title: normalized.title, destination: normalized.destination, region: normalized.region, category: normalized.category, duration_label: normalized.duration, difficulty: normalized.difficulty, cover_image_url: normalized.image || null, short_description: normalized.blurb, detailed_description: normalized.description, published: normalized.published ?? false, updated_at: new Date().toISOString() }).eq("slug", payload.originalSlug).select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published").single();
    if (error) return NextResponse.json({ error: "Unable to update this trip." }, { status: 400 });
    return NextResponse.json({ trip: data, mode: "supabase" });
  }
  const index = tripStore.findIndex((trip) => trip.slug === payload.originalSlug);
  if (index < 0) return NextResponse.json({ error: "Trip not found." }, { status: 404 });
  tripStore[index] = { ...tripStore[index], ...normalized, category: normalized.category as TripCategory, difficulty: normalized.difficulty as Difficulty, duration: normalized.duration ?? tripStore[index].duration, image: normalized.image ?? tripStore[index].image, description: normalized.description ?? tripStore[index].description, blurb: normalized.blurb ?? tripStore[index].blurb };
  return NextResponse.json({ trip: tripStore[index], mode: "local" });
}
