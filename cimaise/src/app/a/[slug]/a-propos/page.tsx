import type { Metadata } from "next";
import { siteUrl } from "@/lib/config";
import { getExhibitions, getPortrait, loadSite } from "@/lib/data";

type P = PageProps<"/a/[slug]/a-propos">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  return { title: "À propos", alternates: { canonical: `${siteUrl((await params).slug)}/a-propos` } };
}

export default async function Page({ params }: P) {
  const { site } = await loadSite((await params).slug);
  const [shows, portrait] = await Promise.all([getExhibitions(site.user_id), getPortrait(site)]);
  return (
    <div className="about">
      {portrait && <img src={portrait.src} srcSet={`${portrait.src} 800w, ${portrait.large} 2000w`} sizes="(min-width: 900px) 35vw, 90vw" width={portrait.width} height={portrait.height} alt={`Portrait de ${site.name}`} />}
      <div className="about-text">
        <h1>{site.name}</h1>
        <p>{[site.discipline, site.city].filter(Boolean).join(", ")}</p>
        {site.bio && <p className="pre">{site.bio}</p>}
        {site.statement && <section><h2>Démarche</h2><p className="pre">{site.statement}</p></section>}
        {shows.length > 0 && (
          <section>
            <h2>Expositions</h2>
            <ul className="cv">
              {shows.map((e) => <li key={e.id}><span>{e.year}</span><span><em>{e.title}</em>{[e.venue, e.city].filter(Boolean).map((x) => `, ${x}`)} <small>({e.kind})</small></span></li>)}
            </ul>
          </section>
        )}
        {(site.website || site.instagram) && (
          <p className="links">
            {site.website && <a href={site.website} rel="noopener nofollow ugc">{new URL(site.website).hostname.replace(/^www\./, "")}</a>}
            {site.instagram && <a href={`https://www.instagram.com/${site.instagram}/`} rel="noopener nofollow ugc">Instagram @{site.instagram}</a>}
          </p>
        )}
      </div>
    </div>
  );
}
