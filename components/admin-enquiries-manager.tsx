"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

type Enquiry = { id: string; name: string; email: string; phone: string; travellers?: number | null; preferred_date?: string | null; message: string; status: string; created_at?: string; createdAt?: string };

export function AdminEnquiriesManager({ initialEnquiries }: { initialEnquiries: Enquiry[] }) {
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [updating, setUpdating] = useState("");
  const update = async (id: string, status: string) => { setUpdating(id); const response = await fetch("/api/admin/enquiries", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) }); const data = await response.json(); setUpdating(""); if (response.ok) setEnquiries((current) => current.map((item) => item.id === id ? { ...item, status } : item)); else window.alert(data.error ?? "Unable to update enquiry"); };
  return <div className="mt-8 space-y-4">{enquiries.length ? enquiries.map((enquiry) => <article key={enquiry.id} className="rounded-[1.5rem] bg-white p-6"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-start"><div><div className="flex flex-wrap items-center gap-3"><h2 className="text-lg font-semibold">{enquiry.name}</h2><span className="rounded-full bg-sand px-3 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-clay">{enquiry.status.replace("_", " ")}</span></div><p className="mt-2 text-sm text-ink/55">{enquiry.email} · {enquiry.phone}{enquiry.travellers ? ` · ${enquiry.travellers} travellers` : ""}</p></div><select value={enquiry.status} onChange={(event) => update(enquiry.id, event.target.value)} disabled={updating === enquiry.id} className="rounded-full border border-ink/15 bg-cream px-3 py-2 text-xs font-semibold outline-none focus:border-forest">{["new", "in_progress", "resolved"].map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}</select></div><p className="mt-5 max-w-3xl text-sm leading-7 text-ink/65">{enquiry.message}</p>{updating === enquiry.id && <p className="mt-4 inline-flex items-center gap-2 text-xs text-ink/45"><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving status…</p>}</article>) : <div className="rounded-[1.5rem] bg-white p-8 text-sm text-ink/55">New enquiries will appear here.</div>}</div>;
}
