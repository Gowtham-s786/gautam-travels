import { MetadataRoute } from "next";
import { getTrips } from "@/lib/trips";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const trips = await getTrips();
  const staticPaths = [
    "", "/trips", "/destinations", "/about", "/contact", "/faq",
    "/policies/terms", "/policies/cancellation", "/policies/privacy",
  ];
  return [
    ...staticPaths.map((path) => ({
      url: base + path,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...trips.map((trip) => ({
      url: base + "/trips/" + trip.slug,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
  ];
}
