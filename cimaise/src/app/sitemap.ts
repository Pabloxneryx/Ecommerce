import type { MetadataRoute } from "next";
import { config, siteUrl } from "@/lib/config";
import { q } from "@/lib/db";
import { workPath } from "@/lib/options";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sites = await q<{ slug: string }>("select slug from sites where published and not suspended and member_active(user_id)");
  const works = await q<{ slug: string; id: number; title: string }>(
    "select s.slug, w.id, w.title from artworks w join sites s on s.user_id = w.user_id where s.published and not s.suspended and member_active(s.user_id) and w.visible order by w.id desc limit 40000");
  const posts = await q<{ slug: string; id: number }>("select s.slug, p.id from posts p join sites s on s.user_id = p.user_id where p.visible and site_public(p.user_id) order by p.id desc limit 5000");
  const shows = await q<{ slug: string }>("select slug from collectives where published");
  return [
    ...["", "/artistes", "/oeuvres", "/expositions", "/agenda", "/inscription"].map((p) => ({ url: config.url + p })),
    ...sites.flatMap((s) => ["", "/a-propos"].map((p) => ({ url: siteUrl(s.slug) + p }))),
    ...shows.map((s) => ({ url: `${config.url}/expositions/${s.slug}` })),
    ...posts.map((p) => ({ url: `${siteUrl(p.slug)}/actualites/${p.id}` })),
    ...works.map((w) => ({ url: siteUrl(w.slug) + workPath(w) })),
  ];
}
