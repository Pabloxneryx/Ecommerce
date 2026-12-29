import Link from "next/link";
import type { ReactNode } from "react";
import { formatPrice, formatSize, STATUSES, workPath, type SiteFace, type Work } from "@/lib/options";
import { PALETTES } from "@/lib/themes";

// Composants sans accès serveur : ils servent aux sites publics, à l'aperçu de l'éditeur et à la démo de l'accueil.

export function SiteFrame({ site, base, children, footer, preview }: { preview?: boolean; site: SiteFace; base: string; children: ReactNode; footer?: ReactNode }) {
  const p = PALETTES[site.palette];
  return (
    <div className={`site font-${site.font} cadre-${site.cadre} tete-${site.entete}`} style={{ "--bg": p.bg, "--ink": p.ink } as React.CSSProperties}>
      <div className="site-in">
        <header className="site-head">
          <Link prefetch={preview ? false : undefined} href={base || "/"} className="site-name">{site.name}</Link>
          <nav aria-label="Site de l'artiste">
            <Link prefetch={preview ? false : undefined} href={base || "/"}>Œuvres</Link>
            <Link prefetch={preview ? false : undefined} href={`${base}/a-propos`}>À propos</Link>
            <Link prefetch={preview ? false : undefined} href={`${base}/contact`}>Contact</Link>
          </nav>
        </header>
        <div className="site-main">{children}</div>
        {footer}
      </div>
    </div>
  );
}

const SIZES: Partial<Record<SiteFace["layout"], string>> = { mosaique: "(min-width: 900px) 33vw, 50vw", grille: "(min-width: 900px) 33vw, 50vw", planche: "200px", index: "140px" };

export const workMeta = (w: Work) => [w.technique, formatSize(w), w.year].filter(Boolean).join(", ");

/** « Vendue » prime sur le prix ; un prix absent n'affiche rien. */
export function workDeal(w: Work) {
  if (w.status !== "disponible") return STATUSES[w.status];
  return w.price_cents != null ? formatPrice(w.price_cents) : "";
}

function Cartel({ w }: { w: Work }) {
  const deal = workDeal(w);
  return (
    <figcaption>
      <strong>{w.title}</strong>
      {workMeta(w) && <span>{workMeta(w)}</span>}
      {deal && <span className="deal">{deal}</span>}
    </figcaption>
  );
}

export function SiteHome({ site, works, base, series = [], active = "", preview }: { preview?: boolean; site: SiteFace; works: Work[]; base: string; series?: string[]; active?: string }) {
  const intro = site.tagline || [site.discipline, site.city].filter(Boolean).join(", ");
  return (
    <>
      <p className="site-intro">{intro}</p>
      {series.length > 0 && (
        <nav className="series" aria-label="Séries">
          <Link href={base || "/"} aria-current={active ? undefined : "page"}>Toutes</Link>
          {series.map((s) => <Link key={s} href={`${base || "/"}?serie=${encodeURIComponent(s)}`} aria-current={s === active ? "page" : undefined}>{s}</Link>)}
        </nav>
      )}
      {works.length === 0 && <p className="site-empty">L&apos;accrochage est en préparation.</p>}
      <div className={`works works-${site.layout}`} {...(site.layout === "accrochage" && works.length ? { tabIndex: 0, role: "group", "aria-label": "Œuvres, défilement horizontal" } : {})}>
        {works.map((w) => {
          const img = w.images[0];
          return (
            <Link prefetch={preview ? false : undefined} key={w.id} href={base + workPath(w)} className="work">
              <figure style={{ "--r": img ? img.width / img.height : 1 } as React.CSSProperties}>
                {img && <div className="pic"><img src={img.src} srcSet={`${img.src} 800w, ${img.large} 2000w`} sizes={SIZES[site.layout] ?? "(min-width: 900px) 60vw, 90vw"} width={img.width} height={img.height} alt={w.title} loading="lazy" /></div>}
                <Cartel w={w} />
              </figure>
            </Link>
          );
        })}
      </div>
    </>
  );
}
