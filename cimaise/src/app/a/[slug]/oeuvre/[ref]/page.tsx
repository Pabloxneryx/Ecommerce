import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Beacon } from "@/components/Beacon";
import { workDeal, workMeta } from "@/components/SiteView";
import { Video } from "@/components/Video";
import { config } from "@/lib/config";
import { alternates, getWorks, inLang, loadSite } from "@/lib/data";
import { ui } from "@/lib/i18n";
import { workPath } from "@/lib/options";

type P = PageProps<"/a/[slug]/oeuvre/[ref]">;

async function load(params: P["params"]) {
  const { slug, ref } = await params;
  const { site, base, lang } = await loadSite(slug);
  const works = (await getWorks(site.user_id)).map((w) => inLang(w, lang));
  const i = works.findIndex((w) => w.id === Number(ref.split("-").pop()));
  if (i < 0) notFound();
  return { site, base, lang, work: works[i], prev: works[i - 1], next: works[i + 1] };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { site, work, lang } = await load(params);
  const description = work.description.slice(0, 200) || workMeta(work, lang) || undefined;
  return {
    title: work.title,
    description,
    alternates: alternates(site, lang, workPath(work)),
    openGraph: { title: `${work.title}, ${site.name}`, description, siteName: site.name, locale: "fr_FR", images: work.images.slice(0, 1).map((m) => ({ url: m.large, width: m.width, height: m.height })) },
  };
}

export default async function Page({ params }: P) {
  const { site, base, lang, work, prev, next } = await load(params);
  const deal = workDeal(work, lang);
  const t = ui(lang);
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
          <a key={m.id} href={m.large} target="_blank" title={t.big}>
            <img src={m.large} width={m.width} height={m.height} alt={work.images.length > 1 ? `${work.title}, ${t.view} ${i + 1}` : work.title} loading={i ? "lazy" : "eager"} />
          </a>
        ))}
        {work.video_url && <Video url={work.video_url} title={work.title} lang={lang} />}
      </div>
      <div className="piece-text">
        <h1>{work.title}</h1>
        <p>{workMeta(work, lang)}</p>
        {work.series && <p>{t.series}{lang === "en" ? ": " : " : "}<Link href={`${base || "/"}?serie=${encodeURIComponent(work.series)}`}>{work.series}</Link></p>}
        {deal && <p className="deal">{deal}</p>}
        {work.description && <p className="pre">{work.description}</p>}
        <Link className="site-btn" href={`${base}/contact?oeuvre=${work.id}`}>{t.ask}</Link>
        <nav className="piece-nav" aria-label={t.near}>
          {prev ? <Link href={base + workPath(prev)}>← {prev.title}</Link> : <span />}
          {next && <Link href={base + workPath(next)}>{next.title} →</Link>}
        </nav>
      </div>
      <Beacon slug={site.slug} work={work.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </article>
  );
}
