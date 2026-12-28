import type { Metadata } from "next";
import Link from "next/link";
import "@/app/site.css";
import { SiteFrame } from "@/components/SiteView";
import { config } from "@/lib/config";
import { loadSite } from "@/lib/data";

export async function generateMetadata({ params }: LayoutProps<"/a/[slug]">): Promise<Metadata> {
  const { site } = await loadSite((await params).slug);
  const description = site.tagline || [site.name, site.discipline, site.city].filter(Boolean).join(", ");
  return {
    metadataBase: new URL(config.url),
    title: { default: `${site.name}, ${site.discipline.toLowerCase()}`, template: `%s · ${site.name}` },
    description,
    openGraph: { siteName: site.name, locale: "fr_FR", type: "website", description },
    ...(site.published && !site.suspended && site.active ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function Layout({ children, params }: LayoutProps<"/a/[slug]">) {
  const { site, base } = await loadSite((await params).slug);
  return (
    <>
      {(!site.published || site.suspended || !site.active) && (
        <p className="draft-bar">
          {site.suspended ? "Ce site est suspendu par la modération." : !site.active ? "Site masqué au public : la cotisation n'est plus à jour." : "Brouillon : vous seul pouvez voir cette page."} <Link href="/espace">Retour à mon espace</Link>
        </p>
      )}
      <SiteFrame site={site} base={base} footer={
        <footer className="site-foot">
          <span>© {site.name}. Œuvres protégées, reproduction interdite sans accord.</span>
          <span>
            <a href={config.url}>Hébergé par {config.name}</a>
            <a href={`${config.url}/signaler?site=${site.slug}`}>Signaler</a>
          </span>
        </footer>
      }>
        <main>{children}</main>
      </SiteFrame>
    </>
  );
}
