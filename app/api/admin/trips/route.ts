import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase } from "@/lib/admin";

const tripSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(3).max(120),
  destination: z.string().trim().min(2).max(120),
  region: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().min(2).max(40).default("Weekend escape"),
  duration: z.string().trim().min(2).max(60).default("1 day"),
  difficulty: z.string().trim().min(2).max(40).default("Easy"),
  image: z.string().trim().max(1200).optional().default(""),
  blurb: z.string().trim().max(240).optional().default(""),
  description: z.string().trim().max(12000).optional().default(""),
  published: z.boolean().optional().default(false),
  startingPriceInr: z.coerce.number().int().min(0).max(1000000).optional().default(0),
});

export async function GET() {
  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const { data, error } = await supabase.from("trips")
    .select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published,starting_price_inr")
    .order("title");
  if (error) return NextResponse.json({ error: "Unable to load trips." }, { status: 503 });
  return NextResponse.json({ trips: data ?? [] });
}

export async function POST(request: Request) {
  const parsed = tripSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the title, slug and destination fields." }, { status: 400 });
  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const value = parsed.data;
  const { data, error } = await supabase.from("trips").insert({
    slug: value.slug,
    code: value.slug.slice(0, 2).toUpperCase(),
    title: value.title,
    destination: value.destination,
    region: value.region || value.destination,
    category: value.category,
    duration_label: value.duration,
    nights: 0,
    difficulty: value.difficulty,
    cover_image_url: value.image || null,
    short_description: value.blurb,
    detailed_description: value.description,
    published: value.published,
    starting_price_inr: value.startingPriceInr,
  }).select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published,starting_price_inr").single();

  if (error) return NextResponse.json({ error: "Unable to create this trip. Check that its slug is unique." }, { status: 400 });
  return NextResponse.json({ trip: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const payload = await request.json().catch(() => null) as (z.infer<typeof tripSchema> & { originalSlug?: string }) | null;
  if (!payload?.originalSlug) return NextResponse.json({ error: "Original trip slug is required." }, { status: 400 });
  const parsed = tripSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the title, slug and destination fields." }, { status: 400 });

  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const value = parsed.data;
  const { data, error } = await supabase.from("trips").update({
    slug: value.slug,
    title: value.title,
    destination: value.destination,
    region: value.region || value.destination,
    category: value.category,
    duration_label: value.duration,
    difficulty: value.difficulty,
    cover_image_url: value.image || null,
    short_description: value.blurb,
    detailed_description: value.description,
    published: value.published,
    starting_price_inr: value.startingPriceInr,
    updated_at: new Date().toISOString(),
  }).eq("slug", payload.originalSlug)
    .select("id,slug,title,destination,region,category,duration_label,nights,difficulty,cover_image_url,short_description,detailed_description,published,starting_price_inr")
    .single();

  if (error) return NextResponse.json({ error: "Unable to update this trip." }, { status: 400 });
  return NextResponse.json({ trip: data });
}
