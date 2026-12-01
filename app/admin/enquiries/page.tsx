import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAdminSupabase } from "@/lib/admin";
import { enquiryStore } from "@/lib/store";
import { AdminEnquiriesManager } from "@/components/admin-enquiries-manager";

export const metadata = { title: "Manage enquiries" };
export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const supabase = await getAdminSupabase();
  const { data } = supabase ? await supabase.from("enquiries").select("id,name,email,phone,travellers,preferred_date,message,status,created_at").order("created_at", { ascending: false }) : { data: enquiryStore };
  return <main className="min-h-screen bg-[#eef0ea] pt-24"><section className="mx-auto max-w-6xl px-5 pb-20 lg:px-8"><Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Overview</Link><div className="mt-8 rounded-[2rem] bg-ink p-8 text-white md:p-12"><p className="eyebrow text-saffron">GoMadlers / Admin · Enquiries</p><h1 className="mt-5 font-display text-5xl tracking-[-.05em]">Turn questions into good plans.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-white/60">Review new enquiries and move them through follow-up without losing the context of the trip they are asking about.</p></div><AdminEnquiriesManager initialEnquiries={(data ?? []) as never[]} /></section></main>;
}
