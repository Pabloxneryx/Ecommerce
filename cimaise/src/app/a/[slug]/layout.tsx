import type { Metadata } from "next";
import Link from "next/link";
import "@/app/site.css";
import { Logo } from "@/components/Logo";
import { SiteFrame } from "@/components/SiteView";
import { config } from "@/lib/config";
import { loadSite } from "@/lib/data";
import { ui } from "@/lib/i18n";

export async function generateMetadata({ params }: LayoutProps<"/a/[slug]">): Promise<Metadata> {
  const { site, lang } = await loadSite((await params).slug);
  const description = site.tagline || [site.name, site.discipline, site.city].filter(Boolean).join(", ");
  return {
    metadataBase: new URL(config.url),
    title: { default: `${site.name}, ${site.discipline.toLowerCase()}`, template: `%s · ${site.name}` },
    description,
    openGraph: { siteName: site.name, locale: lang === "en" ? "en_GB" : "fr_FR", type: "website", description },
    ...(site.published && !site.suspended && site.active ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function Layout({ children, params }: LayoutProps<"/a/[slug]">) {
  const { site, base, root, lang, news } = await loadSite((await params).slug);
  const t = ui(lang);
  return (
    <>
      {(!site.published || site.suspended || !site.active) && (
        <p className="draft-bar">
          {site.suspended ? "Ce site est suspendu par la modération." : !site.active ? "Site masqué au public : la cotisation n'est plus à jour." : "Brouillon : vous seul pouvez voir cette page."} <Link href="/espace">Retour à mon espace</Link>
        </p>
      )}
      <SiteFrame site={site} base={base} lang={lang} news={news} footer={
        <footer className="site-foot">
          <Logo />
          <span>© {site.name}. {t.rights}</span>
          <span>
            {/* Lien simple : les deux langues partagent les mêmes routes, le routeur garderait l'ancienne en mémoire. */}
            {site.english && <a href={lang === "en" ? root || "/" : `${root}/en`} lang={lang === "en" ? "fr" : "en"}>{t.other}</a>}
            <a href={config.url}>{t.hosted} {config.name}</a>
            <a href={`${config.url}/signaler?site=${site.slug}`}>{t.report}</a>
          </span>
        </footer>
      }>
        <main>{children}</main>
      </SiteFrame>
    </>
  );
}
