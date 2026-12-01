import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase } from "@/lib/admin";

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "in_progress", "resolved"]),
});

export async function GET() {
  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const { data, error } = await supabase.from("enquiries")
    .select("id,name,email,phone,travellers,preferred_date,message,status,created_at,trips(title)")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Unable to load enquiries." }, { status: 503 });
  return NextResponse.json({ enquiries: data ?? [] });
}

export async function PATCH(request: Request) {
  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid enquiry update." }, { status: 400 });
  const supabase = await getAdminSupabase();
  if (!supabase) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const { data, error } = await supabase.from("enquiries")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id,name,email,phone,travellers,preferred_date,message,status,created_at")
    .single();
  if (error) return NextResponse.json({ error: "Unable to update this enquiry." }, { status: 400 });
  return NextResponse.json({ enquiry: data });
}
