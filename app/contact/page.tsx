"use client";

import { FormEvent, useState } from "react";
import { MapPin } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/button";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSending(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error || "We could not save your enquiry. Please try again.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("We could not reach the enquiry service. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return <main className="pt-28"><section className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
    <div><SectionHeading eyebrow="Start a conversation" title={<>Tell us what<br /><em className="font-normal text-forest">you have in mind.</em></>} description="A weekend away, a private group trip or just a question before you book—we are happy to help." />
      <div className="mt-10 rounded-2xl bg-white p-5 text-sm leading-6 text-ink/60"><span className="flex items-center gap-3"><MapPin className="h-4 w-4 text-forest" />Bengaluru, India</span><p className="mt-4">Use the form to send your question or trip enquiry. Include the experience name and preferred date where relevant.</p></div>
    </div>
    <div className="rounded-[2rem] bg-white p-6 shadow-soft md:p-10">{submitted
      ? <div className="flex min-h-[420px] flex-col items-center justify-center text-center"><div className="grid h-14 w-14 place-items-center rounded-full bg-saffron/20 text-forest">✓</div><h2 className="mt-6 font-display text-4xl">We got your note.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-ink/55">Your enquiry has been received. Our team will review it and follow up using the contact details you shared.</p><Button href="/trips" className="mt-8">Browse experiences</Button></div>
      : <form onSubmit={submit} className="space-y-5"><div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Your name<input required name="name" className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="Your name" /></label><label className="text-sm font-semibold">Email<input required type="email" name="email" className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="you@email.com" /></label></div><div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Mobile number<input required name="phone" className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="+91 98765 43210" /></label><label className="text-sm font-semibold">Number of travellers<input type="number" name="travellers" min="1" max="50" className="mt-2 w-full rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="2" /></label></div><label className="text-sm font-semibold">What can we help with?<textarea required name="message" rows={6} className="mt-2 w-full resize-none rounded-xl border border-ink/15 bg-cream px-4 py-3 text-sm font-normal outline-none focus:border-forest" placeholder="Tell us about the kind of trip you are thinking about..." /></label>{error && <p role="alert" className="text-sm text-clay">{error}</p>}<Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send enquiry"}</Button></form>}
    </div>
  </section></main>;
}
