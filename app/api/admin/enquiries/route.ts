import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/admin";
import { enquiryStore } from "@/lib/store";

export async function GET() {
  const supabase = await getAdminSupabase();
  if (supabase) {
    const { data, error } = await supabase.from("enquiries").select("id,name,email,phone,travellers,preferred_date,message,status,created_at,trips(title)").order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: "Unable to load enquiries." }, { status: 503 });
    return NextResponse.json({ enquiries: data ?? [], mode: "supabase" });
  }
  return NextResponse.json({ enquiries: enquiryStore, mode: "local" });
}

export async function PATCH(request: Request) {
  const { id, status } = await request.json() as { id?: string; status?: "new" | "in_progress" | "resolved" };
  if (!id || !status || !["new", "in_progress", "resolved"].includes(status)) return NextResponse.json({ error: "Invalid enquiry update." }, { status: 400 });
  const supabase = await getAdminSupabase();
  if (supabase) {
    const { data, error } = await supabase.from("enquiries").update({ status }).eq("id", id).select("id,name,email,phone,travellers,preferred_date,message,status,created_at").single();
    if (error) return NextResponse.json({ error: "Unable to update the enquiry." }, { status: 400 });
    return NextResponse.json({ enquiry: data });
  }
  const enquiry = enquiryStore.find((item) => item.id === id);
  if (!enquiry) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  enquiry.status = status === "in_progress" ? "in-progress" : status;
  return NextResponse.json({ enquiry });
}
