import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { stories } from "@/lib/content";

export function generateStaticParams() { return stories.map((story) => ({ slug: story.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = stories.find((item) => item.slug === slug);
  return { title: story?.title ?? "Story" };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = stories.find((item) => item.slug === slug);
  if (!story) notFound();
  return <main className="pt-28"><article className="mx-auto max-w-3xl px-5 pb-24 lg:px-8"><Link href="/stories" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-forest"><ArrowLeft className="h-4 w-4" /> Stories</Link><div className="mt-10"><p className="eyebrow text-clay">{story.category} · {story.date}</p><h1 className="mt-5 font-display text-6xl leading-[.95] tracking-[-.06em] md:text-8xl">{story.title}</h1><p className="mt-7 text-xl leading-8 text-ink/60">{story.excerpt}</p></div><div className="mt-14 space-y-7 text-base leading-8 text-ink/65">{story.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div><div className="mt-14 rounded-[1.75rem] bg-sand/55 p-7"><p className="eyebrow text-clay">Keep exploring</p><p className="mt-3 font-display text-3xl">A good route is waiting.</p><Link href="/trips" className="mt-6 inline-flex text-sm font-semibold text-forest">Browse experiences ↗</Link></div></article></main>;
}
