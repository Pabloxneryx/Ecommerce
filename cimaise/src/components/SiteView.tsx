import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_EN, ui, type Lang } from "@/lib/i18n";
import { formatPrice, formatSize, STATUSES, workPath, type SiteFace, type Work } from "@/lib/options";
import { PALETTES, type Look } from "@/lib/themes";

// Composants sans accès serveur : ils servent aux sites publics, à l'aperçu de l'éditeur, à la démo et aux expositions collectives.

/** Classes et couleurs d'un thème, à poser sur l'élément qui porte la classe « site ». */
export const lookProps = (l: Look) => ({
  className: `site font-${l.font} cadre-${l.cadre} tete-${l.entete}`,
  style: { "--bg": PALETTES[l.palette].bg, "--ink": PALETTES[l.palette].ink } as React.CSSProperties,
});

export function SiteFrame({ site, base, children, footer, preview, lang = "fr", news }: { preview?: boolean; site: SiteFace; base: string; children: ReactNode; footer?: ReactNode; lang?: Lang; news?: boolean }) {
  const t = ui(lang);
  const prefetch = preview ? false : undefined;
  const links = [["", t.works], ...(news ? [["/actualites", t.news]] : []), ["/a-propos", t.about], ["/contact", t.contact]];
  return (
    <div {...lookProps(site)} lang={lang}>
      <div className="site-in">
        <header className="site-head">
          <Link prefetch={prefetch} href={base || "/"} className="site-name">{site.name}</Link>
          <nav aria-label={t.siteNav}>{links.map(([path, label]) => <Link key={path} prefetch={prefetch} href={base + path || "/"}>{label}</Link>)}</nav>
        </header>
        <div className="site-main">{children}</div>
        {footer}
      </div>
    </div>
  );
}

const SIZES: Partial<Record<Look["layout"], string>> = { mosaique: "(min-width: 900px) 33vw, 50vw", grille: "(min-width: 900px) 33vw, 50vw", planche: "200px", index: "140px" };

export const workMeta = (w: Work, lang: Lang = "fr") => [w.technique, formatSize(w, lang), w.year].filter(Boolean).join(", ");

/** « Vendue » prime sur le prix ; un prix absent n'affiche rien. */
export function workDeal(w: Work, lang: Lang = "fr") {
  if (w.status !== "disponible") return lang === "en" ? STATUS_EN[w.status] : STATUSES[w.status];
  return w.price_cents != null ? formatPrice(w.price_cents, lang) : "";
}

/** L'accrochage. `artist` n'est indiqué que dans les expositions collectives. */
export function Works({ items, layout, lang = "fr", preview }: { items: { work: Work; href: string; artist?: string }[]; layout: Look["layout"]; lang?: Lang; preview?: boolean }) {
  return (
    <div className={`works works-${layout}`} {...(layout === "accrochage" && items.length ? { tabIndex: 0, role: "group", "aria-label": ui(lang).scroll } : {})}>
      {items.map(({ work: w, href, artist }) => {
        const img = w.images[0];
        const deal = workDeal(w, lang);
        return (
          <Link prefetch={preview ? false : undefined} key={w.id} href={href} className="work">
            <figure style={{ "--r": img ? img.width / img.height : 1 } as React.CSSProperties}>
              {img && <div className="pic"><img src={img.src} srcSet={`${img.src} 800w, ${img.large} 2000w`} sizes={SIZES[layout] ?? "(min-width: 900px) 60vw, 90vw"} width={img.width} height={img.height} alt={w.title} loading="lazy" /></div>}
              <figcaption>
                <strong>{w.title}</strong>
                {artist && <span>{artist}</span>}
                {workMeta(w, lang) && <span>{workMeta(w, lang)}</span>}
                {deal && <span className="deal">{deal}</span>}
              </figcaption>
            </figure>
          </Link>
        );
      })}
    </div>
  );
}

export function SiteHome({ site, works, base, series = [], active = "", preview, lang = "fr" }: { preview?: boolean; site: SiteFace; works: Work[]; base: string; series?: string[]; active?: string; lang?: Lang }) {
  const t = ui(lang);
  return (
    <>
      <p className="site-intro">{site.tagline || [site.discipline, site.city].filter(Boolean).join(", ")}</p>
      {series.length > 0 && (
        <nav className="series" aria-label={t.seriesNav}>
          <Link href={base || "/"} aria-current={active ? undefined : "page"}>{t.all}</Link>
          {series.map((s) => <Link key={s} href={`${base || "/"}?serie=${encodeURIComponent(s)}`} aria-current={s === active ? "page" : undefined}>{s}</Link>)}
        </nav>
      )}
      {works.length === 0 && <p className="site-empty">{t.empty}</p>}
      <Works items={works.map((work) => ({ work, href: base + workPath(work) }))} layout={site.layout} lang={lang} preview={preview} />
    </>
  );
}
