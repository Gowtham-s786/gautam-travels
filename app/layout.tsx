import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "GoMadlers Tribe · Explore · Connect · Belong", template: "%s · GoMadlers Tribe" },
  description: "Guided treks, small-group trips and fitness experiences from Bengaluru for people who want to explore more and connect better.",
  openGraph: { title: "GoMadlers Tribe · Explore · Connect · Belong", description: "Guided treks, weekend trips and outdoor experiences from Bengaluru.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><Navbar />{children}<Footer /></body></html>;
}
