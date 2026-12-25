import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { workDeal, workMeta } from "@/components/SiteView";
import { config, siteUrl } from "@/lib/config";
import { getWorks, loadSite } from "@/lib/data";
import { workPath } from "@/lib/options";

type P = PageProps<"/a/[slug]/oeuvre/[ref]">;

async function load(params: P["params"]) {
  const { slug, ref } = await params;
  const { site, base } = await loadSite(slug);
  const works = await getWorks(site.user_id);
  const i = works.findIndex((w) => w.id === Number(ref.split("-").pop()));
  if (i < 0) notFound();
  return { site, base, work: works[i], prev: works[i - 1], next: works[i + 1] };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { site, work } = await load(params);
  const description = work.description.slice(0, 200) || workMeta(work) || undefined;
  return {
    title: work.title,
    description,
    alternates: { canonical: siteUrl(site.slug) + workPath(work) },
    openGraph: { title: `${work.title}, ${site.name}`, description, siteName: site.name, locale: "fr_FR", images: work.images.slice(0, 1).map((m) => ({ url: m.large, width: m.width, height: m.height })) },
  };
}

export default async function Page({ params }: P) {
  const { site, base, work, prev, next } = await load(params);
  const deal = workDeal(work);
  const ld = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: work.title,
    creator: { "@type": "Person", name: site.name },
    image: work.images.map((m) => config.url + m.large),
    artMedium: work.technique || undefined,
    dateCreated: work.year || undefined,
    description: work.description || undefined,
  };
  return (
    <article className="piece">
      <div className="piece-pics">
        {work.images.map((m, i) => (
          <a key={m.id} href={m.large} target="_blank" title="Voir en grand">
            <img src={m.large} width={m.width} height={m.height} alt={work.images.length > 1 ? `${work.title}, vue ${i + 1}` : work.title} loading={i ? "lazy" : "eager"} />
          </a>
        ))}
      </div>
      <div className="piece-text">
        <h1>{work.title}</h1>
        <p>{workMeta(work)}</p>
        {work.series && <p>Série : <Link href={`${base || "/"}?serie=${encodeURIComponent(work.series)}`}>{work.series}</Link></p>}
        {deal && <p className="deal">{deal}</p>}
        {work.description && <p className="pre">{work.description}</p>}
        <Link className="site-btn" href={`${base}/contact?oeuvre=${work.id}`}>Demander des informations</Link>
        <nav className="piece-nav" aria-label="Œuvres voisines">
          {prev ? <Link href={base + workPath(prev)}>← {prev.title}</Link> : <span />}
          {next && <Link href={base + workPath(next)}>{next.title} →</Link>}
        </nav>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </article>
  );
}
