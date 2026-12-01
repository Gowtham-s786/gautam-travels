import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { stories } from "@/lib/content";

export const metadata = { title: "Stories & trek guides" };

export default function StoriesPage() {
  return <main className="pt-28"><section className="mx-auto max-w-7xl px-5 pb-24 lg:px-8"><SectionHeading eyebrow="Journal" title={<>Stories for the<br /><em className="font-normal text-forest">curious.</em></>} description="Trip reports, destination guides, fitness notes and community updates from the people who make GoMadlers what it is." /><div className="mt-14 grid gap-5 md:grid-cols-2">{stories.map((story, index) => <article key={story.slug} className={`rounded-[1.75rem] p-7 ${index === 0 ? "bg-forest text-white" : "border border-ink/10 bg-white"}`}><div className={`flex items-center justify-between text-[10px] font-bold uppercase tracking-[.16em] ${index === 0 ? "text-saffron" : "text-clay"}`}><span>{story.category}</span><span>{story.date}</span></div><h2 className="mt-16 max-w-md font-display text-4xl leading-tight tracking-[-.04em]">{story.title}</h2><p className={`mt-4 max-w-md text-sm leading-7 ${index === 0 ? "text-white/65" : "text-ink/55"}`}>{story.excerpt}</p><Link href={`/stories/${story.slug}`} className={`mt-8 inline-flex items-center gap-2 text-sm font-semibold ${index === 0 ? "text-white" : "text-forest"}`}>Read story <ArrowUpRight className="h-4 w-4" /></Link></article>)}</div></section></main>;
}
