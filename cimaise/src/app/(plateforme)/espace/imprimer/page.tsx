import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { Labels } from "@/components/Labels";
import { workDeal, workMeta } from "@/components/SiteView";
import { requireUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { getOwnSite, getWorks } from "@/lib/data";
import { workPath } from "@/lib/options";

export const metadata: Metadata = { title: "Imprimer" };

const qr = (url: string) => QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" });

export default async function Page() {
  const user = await requireUser();
  const [site, works] = await Promise.all([getOwnSite(user.id), getWorks(user.id)]);
  const url = siteUrl(site.slug);
  const labels = await Promise.all(works.map(async (w) => ({ id: w.id, title: w.title, meta: workMeta(w), deal: workDeal(w), qr: await qr(url + workPath(w)) })));
  return (
    <>
      <div className="no-print">
        <h1>Imprimer</h1>
        <div className="two">
          <section><h2>Portfolio en PDF</h2><p>Un dossier A4 avec votre présentation, vos œuvres visibles et votre parcours.</p>{works.length ? <a className="btn" href="/espace/portfolio" download>Télécharger mon portfolio</a> : <p className="empty">Ajoutez d&apos;abord une œuvre.</p>}</section>
          <section><h2>Cartels avec QR code</h2><p>Une étiquette par œuvre. Le QR code ouvre sa fiche sur votre site.</p>
            {(!site.published || !site.active) && <p className="notice bad">Votre site n&apos;est pas en ligne : les QR codes ne mèneront nulle part tant qu&apos;il est masqué.</p>}
            <p>Imprimez une fois l&apos;<Link href="/espace/site">adresse de votre site</Link> choisie : la changer rend les QR codes inutilisables.</p></section>
        </div>
      </div>
      {works.length > 0 && <Labels labels={labels} artist={site.name} site={{ url: url.replace(/^https?:\/\//, ""), qr: await qr(url) }} />}
    </>
  );
}
