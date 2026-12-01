import Link from "next/link";
import { ArrowLeft, CheckCircle2, MapPin, Mountain } from "lucide-react";
import { notFound } from "next/navigation";
import { Button } from "@/components/button";
import { trekGuides } from "@/lib/content";

export function generateStaticParams() { return trekGuides.map((guide) => ({ slug: guide.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = trekGuides.find((item) => item.slug === slug);
  return { title: guide?.title ?? "Trek guide" };
}

export default async function TrekGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = trekGuides.find((item) => item.slug === slug);
  if (!guide) notFound();
  return <main className="pt-28"><section className="mx-auto max-w-5xl px-5 pb-24 lg:px-8"><Link href="/trek-library" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Trek library</Link><div className="mt-8 rounded-[2rem] bg-forest p-8 text-white md:p-12"><div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[.15em] text-white/60"><span className="rounded-full bg-saffron px-3 py-1 text-ink">{guide.difficulty}</span><span>{guide.region}</span></div><h1 className="mt-7 font-display text-6xl tracking-[-.06em] md:text-8xl">{guide.title}</h1><p className="mt-5 flex items-center gap-2 text-sm text-white/65"><MapPin className="h-4 w-4 text-saffron" />{guide.region}</p></div><div className="mt-6 grid gap-4 sm:grid-cols-4">{[["Distance", guide.distance], ["Elevation", guide.elevation], ["Best season", guide.season], ["Route feel", guide.difficulty]].map(([label, value]) => <div key={label} className="rounded-2xl bg-white p-5"><p className="text-xs text-ink/45">{label}</p><p className="mt-3 font-semibold">{value}</p></div>)}</div><div className="mt-14 grid gap-10 lg:grid-cols-[1.15fr_.85fr]"><div className="space-y-6 text-base leading-8 text-ink/65">{guide.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div><aside className="rounded-[1.75rem] bg-sand/55 p-7"><Mountain className="h-6 w-6 text-forest" /><h2 className="mt-8 font-display text-3xl">Go prepared.</h2><ul className="mt-6 space-y-4 text-sm text-ink/60"><li className="flex gap-3"><CheckCircle2 className="h-4 w-4 shrink-0 text-forest" />Wear tested shoes with grip.</li><li className="flex gap-3"><CheckCircle2 className="h-4 w-4 shrink-0 text-forest" />Carry water, a light layer and personal medication.</li><li className="flex gap-3"><CheckCircle2 className="h-4 w-4 shrink-0 text-forest" />Check weather, access and local guidance before leaving.</li></ul><Button href="/trips" className="mt-8 w-full">Find a matching experience</Button></aside></div></section></main>;
}
