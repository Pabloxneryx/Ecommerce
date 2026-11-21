import type { MetadataRoute } from "next";
import { products } from "@/lib/products";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/boutique", "/a-propos", "/faq", "/livraison-retours", "/contact", "/cgv", "/mentions-legales", "/confidentialite"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...products.map((p) => ({ url: `${site.url}/produits/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
