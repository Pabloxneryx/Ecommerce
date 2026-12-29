import path from "node:path";
import { Readable } from "node:stream";
import PDFDocument from "pdfkit";
import { workDeal, workMeta } from "@/components/SiteView";
import { getUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { getExhibitions, getOwnSite, getWorks } from "@/lib/data";
import { q } from "@/lib/db";
import { workPath } from "@/lib/options";

export const maxDuration = 60;

const FONT = path.join(process.cwd(), "assets/fonts/HankenGrotesk_400Regular.ttf");
const BOLD = path.join(process.cwd(), "assets/fonts/HankenGrotesk_700Bold.ttf");
const LOGO = path.join(process.cwd(), "public/logo.png");
const W = 595.28, H = 841.89, M = 56, INK = "#191616", SOFT = "#6b6464";

export async function GET(request: Request) {
  const user = await getUser();
  if (!user) return Response.redirect(new URL("/connexion", process.env.APP_URL || request.url));
  const [site, works, shows] = await Promise.all([getOwnSite(user.id), getWorks(user.id), getExhibitions(user.id)]);
  const url = siteUrl(site.slug);
  const image = async (id: string) => (await q<{ large: Buffer }>("select large from images where id = $1", [id]))[0]?.large;

  const doc = new PDFDocument({ size: "A4", margin: M, font: FONT, info: { Title: `${site.name}, portfolio`, Author: site.name }, lang: "fr-FR" });
  // La police n'a pas d'espace fine insécable (utilisée dans « 1 800 € »).
  const text = (s: string, size: number, o: { bold?: boolean; soft?: boolean; gap?: number; link?: string } = {}) =>
    doc.font(o.bold ? BOLD : FONT).fontSize(size).fillColor(o.soft ? SOFT : INK).text(s.replace(/\u202f/g, "\u00a0"), { width: W - 2 * M, lineGap: size * 0.3, paragraphGap: o.gap ?? 6, link: o.link });

  // Logo de l'association : grand sur la couverture, discret au bas des autres pages.
  const logo = (width: number, y: number) => doc.image(LOGO, W - M - width, y, { width });
  doc.on("pageAdded", () => logo(88, H - 44));

  // Le fichier part au fur et à mesure : un gros portfolio ne remplit pas la mémoire.
  const draw = async () => {
    const cover = works[0]?.images[0] && (await image(works[0].images[0].id));
    if (cover) doc.image(cover, M, M, { fit: [W - 2 * M, 430], align: "center", valign: "center" });
    logo(160, H - M - 42);
    doc.y = 525; doc.x = M;
    text(site.name, 38, { bold: true });
    text([site.discipline, site.city].filter(Boolean).join(", "), 14);
    if (site.tagline) text(site.tagline, 14, { soft: true });
    text(url.replace(/^https?:\/\//, ""), 12, { soft: true, link: url });

    if (site.bio || site.statement) {
      doc.addPage();
      if (site.bio) { text("Biographie", 20, { bold: true, gap: 10 }); text(site.bio, 11.5, { gap: 8 }); }
      if (site.statement) { doc.moveDown(1.2); text("Démarche", 20, { bold: true, gap: 10 }); text(site.statement, 11.5, { gap: 8 }); }
    }
    for (const w of works) {
      doc.addPage();
      const img = w.images[0] && (await image(w.images[0].id));
      const note = w.description.length > 700 ? `${w.description.slice(0, 700).replace(/\s+\S*$/, "")}…` : w.description;
      const room = H - 2 * M - (note ? 230 : 120);
      if (img) {
        const k = Math.min((W - 2 * M) / w.images[0].width, room / w.images[0].height);
        doc.image(img, M, M, { width: w.images[0].width * k, height: w.images[0].height * k });
        doc.y = M + w.images[0].height * k + 20;
      }
      doc.x = M;
      text(w.title, 17, { bold: true, link: url + workPath(w) });
      if (workMeta(w)) text(workMeta(w), 11.5);
      if (workDeal(w)) text(workDeal(w), 11.5);
      if (note) { doc.moveDown(0.4); text(note, 10.5, { soft: true }); }
    }
    if (shows.length) {
      doc.addPage();
      text("Expositions", 20, { bold: true, gap: 12 });
      for (const s of shows) text(`${s.year}   ${[s.title, s.venue, s.city].filter(Boolean).join(", ")} (${s.kind})`, 11.5);
    }
    doc.end();
  };
  draw().catch((e) => doc.destroy(e));
  return new Response(Readable.toWeb(doc as unknown as Readable) as ReadableStream, {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="portfolio-${site.slug}.pdf"`, "cache-control": "private, no-store" },
  });
}
