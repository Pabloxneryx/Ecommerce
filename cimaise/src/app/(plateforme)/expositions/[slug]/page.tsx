import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@/app/site.css";
import { lookProps, Works } from "@/components/SiteView";
import { getUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { getCollective, getCollectiveWorks } from "@/lib/data";
import { workPath } from "@/lib/options";
import { THEMES } from "@/lib/themes";

type P = PageProps<"/expositions/[slug]">;

async function load(params: P["params"]) {
  const c = (await getCollective((await params).slug)) ?? notFound();
  if (!c.published && !(await getUser())?.is_admin) notFound();
  return c;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await load(params);
  return { title: c.title, description: c.intro.slice(0, 200) || undefined, robots: c.published ? undefined : { index: false } };
}

export default async function Page({ params }: P) {
  const c = await load(params);
  const works = await getCollectiveWorks(c.id);
  const look = (THEMES.find((t) => t.label === c.theme) ?? THEMES[0]).look;
  return (
    <div {...lookProps(look)}>
      <div className="site-in show-page">
        <h1>{c.title}</h1>
        {c.intro && <p className="pre site-intro">{c.intro}</p>}
        <Works layout={look.layout} items={works.map((work) => ({ work, artist: work.artist, href: siteUrl(work.slug) + workPath(work) }))} />
      </div>
    </div>
  );
}
