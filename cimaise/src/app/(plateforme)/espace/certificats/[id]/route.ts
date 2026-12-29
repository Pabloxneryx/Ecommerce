import QRCode from "qrcode";
import { getUser } from "@/lib/auth";
import { getCertificate } from "@/lib/certificates";
import { config } from "@/lib/config";
import { formatDays } from "@/lib/i18n";
import { clean, H, LOGO, M, newPdf, pen, sendPdf, W } from "@/lib/pdf";

export async function GET(request: Request, ctx: RouteContext<"/espace/certificats/[id]">) {
  const user = await getUser();
  if (!user) return Response.redirect(new URL("/connexion", process.env.APP_URL || request.url));
  const c = await getCertificate(user.id, Number((await ctx.params).id));
  if (!c || c.revoked) return new Response("Ce certificat n'existe pas ou a été annulé.", { status: 404 });

  const url = `${config.url}/certificat/${c.code}`;
  const doc = newPdf(`Certificat d'authenticité, ${c.title}`, c.artist);
  const inner = W - 2 * M;
  const label = 118, wide = inner - label;
  const rows = [["Artiste", c.artist], ["Titre", c.title], ["Technique", c.technique], ["Dimensions", c.size], ["Année", c.year], ["Exemplaire", c.edition || "Pièce unique"], ["Signature", c.signature], ["Acquéreur", c.owner]].filter(([, v]) => v);
  const oath = "Je certifie avoir réalisé l'œuvre décrite ci-dessus et garantis son authenticité.";

  pen(doc, 25, { bold: true }).text("Certificat d'authenticité", M, M, { width: inner - 140 });
  doc.image(LOGO, W - M - 116, M + 2, { width: 116 });

  // L'image prend la place que le texte laisse : tout tient toujours sur une page.
  const heights = rows.map(([k, v]) => pen(doc, 11.5, { bold: k === "Titre" }).heightOfString(clean(v), { width: wide }) + 6);
  const top = M + 52, foot = H - M - 150;
  const space = foot - top - 24 - heights.reduce((a, b) => a + b, 0) - 34;
  let y = top;
  if (c.image) {
    doc.image(c.image, M, y, { fit: [inner, space], align: "center", valign: "center" });
    y += space + 24;
  }
  rows.forEach(([k, v], i) => {
    pen(doc, 11.5, { soft: true }).text(k, M, y, { width: label });
    pen(doc, 11.5, { bold: k === "Titre" }).text(clean(v), M + label, y, { width: wide });
    y += heights[i];
  });
  pen(doc, 11.5).text(oath, M, y + 10, { width: inner });

  pen(doc, 11.5).text(`Fait à ${c.place}, le ${formatDays(c.issued, c.issued)}`, M, foot, { width: 300 });
  pen(doc, 10, { soft: true }).text("Signature manuscrite de l'artiste", M, foot + 18, { width: 300 });
  doc.moveTo(M, foot + 98).lineTo(M + 250, foot + 98).lineWidth(0.7).strokeColor("#191616").stroke();
  doc.image(await QRCode.toBuffer(url, { margin: 0, width: 500, errorCorrectionLevel: "M" }), W - M - 92, foot, { width: 92 });
  pen(doc, 9.5, { bold: true }).text(c.code, W - M - 130, foot + 98, { width: 130, align: "right", link: url });
  pen(doc, 8.5, { soft: true }).text(`Vérification : ${url.replace(/^https?:\/\//, "")}. Certificat établi par l'artiste, sous sa responsabilité ; ${config.association} n'expertise pas les œuvres.`, M, foot + 122, { width: inner });
  doc.end();
  return sendPdf(doc, `certificat-${c.code}`);
}
