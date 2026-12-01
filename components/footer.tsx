import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return <footer className="bg-ink text-white">
    <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr] lg:px-8">
      <div><Logo light /><p className="mt-6 max-w-xs text-sm leading-7 text-white/60">Guided treks, weekend escapes and outdoor experiences for people who want to explore more and connect better.</p></div>
      <div><p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-saffron">Explore</p><div className="flex flex-col gap-3 text-sm text-white/65"><Link href="/trips" className="hover:text-white">Experiences</Link><Link href="/trek-library" className="hover:text-white">Trek library</Link><Link href="/stories" className="hover:text-white">Stories</Link><Link href="/corporate" className="hover:text-white">Corporate</Link></div></div>
      <div><p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-saffron">Good to know</p><div className="flex flex-col gap-3 text-sm text-white/65"><Link href="/contact" className="hover:text-white">Contact us</Link><Link href="/policies/terms" className="hover:text-white">Terms & conditions</Link><Link href="/policies/cancellation" className="hover:text-white">Cancellation policy</Link><Link href="/policies/privacy" className="hover:text-white">Privacy policy</Link></div></div>
      <div><p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-saffron">Talk to the team</p><p className="max-w-xs text-sm leading-6 text-white/60">For the latest departure dates, trip questions and group enquiries, contact our Bengaluru team.</p><a href="https://wa.me/918553287157" target="_blank" rel="noreferrer" className="mt-5 inline-flex rounded-full border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:border-saffron hover:text-saffron">WhatsApp +91 85532 87157 ↗</a></div>
    </div>
    <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-5 py-5 text-xs text-white/40 sm:flex-row lg:px-8"><span>© 2026 GoMadlers Tribe. Built for better weekends.</span><span>Based in Bengaluru · India</span></div></div>
  </footer>;
}
