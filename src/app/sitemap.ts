import type { MetadataRoute } from "next";
import { exhibitedArtists, listPublished, museumReady } from "@/lib/museum/data";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// Les expositions de démonstration ne sont pas proposées aux moteurs de recherche.
async function museumPages() {
  if (!(await museumReady())) return [];
  const [expos, artists] = await Promise.all([listPublished(), exhibitedArtists()]);
  return [...expos.map((e) => `/musee/expositions/${e.slug}`), ...artists.map((a) => `/musee/artistes/${a.slug}`)];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["/musee", ...(await museumPages().catch(() => []))];
  return pages.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "/musee" ? 1 : 0.7 }));
}
