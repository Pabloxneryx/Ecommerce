import type { MetadataRoute } from "next";
import { products } from "@/lib/products";
import { site } from "@/lib/site";
import { exhibitedArtists, listPublished, museumReady } from "@/lib/museum/data";

export const dynamic = "force-dynamic";

// Les expositions de démonstration ne sont pas proposées aux moteurs de recherche.
async function museumPages() {
  if (!(await museumReady())) return [];
  const [expos, artists] = await Promise.all([listPublished(), exhibitedArtists()]);
  return ["/musee", ...expos.map((e) => `/musee/expositions/${e.slug}`), ...artists.map((a) => `/musee/artistes/${a.slug}`)];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/boutique", "/a-propos", "/faq", "/livraison-retours", "/contact", "/cgv", "/mentions-legales", "/confidentialite"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...products.map((p) => ({ url: `${site.url}/produits/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...(await museumPages().catch(() => [])).map((p) => ({ url: `${site.url}${p}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
