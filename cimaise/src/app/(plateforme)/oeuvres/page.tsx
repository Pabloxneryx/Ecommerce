import type { Metadata } from "next";
import Link from "next/link";
import { Filters, Pager, readFilters } from "@/components/Filters";
import { workDeal } from "@/components/SiteView";
import { siteUrl } from "@/lib/config";
import { exploreWorks } from "@/lib/data";
import { workPath } from "@/lib/options";

export const metadata: Metadata = { title: "Œuvres", description: "Peintures, estampes, photographies, sculptures : les œuvres de tous les artistes hébergés." };

export default async function Page({ searchParams }: PageProps<"/oeuvres">) {
  const f = readFilters(await searchParams);
  const { works, more } = await exploreWorks(f);
  return (
    <div className="wrap page">
      <h1>Œuvres</h1>
      <Filters f={f} path="/oeuvres" dispo />
      {works.length ? (
        <div className="wall">
          {works.map((w) => (
            <a key={w.id} href={siteUrl(w.slug) + workPath(w)}>
              {w.images[0] && <img src={w.images[0].src} width={w.images[0].width} height={w.images[0].height} alt={w.title} loading="lazy" />}
              <strong>{w.title}</strong><span>{w.artist}</span>{workDeal(w) && <span>{workDeal(w)}</span>}
            </a>
          ))}
        </div>
      ) : <p className="empty">{f.q || f.discipline || f.dispo ? "Aucune œuvre ne correspond à cette recherche." : <>Aucune œuvre n&apos;est encore en ligne. <Link href="/inscription">Accrochez la première</Link>.</>}</p>}
      <Pager f={f} path="/oeuvres" more={more} />
    </div>
  );
}
