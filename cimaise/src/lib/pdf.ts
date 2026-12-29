import "server-only";
import path from "node:path";
import { Readable } from "node:stream";
import PDFDocument from "pdfkit";

export const LOGO = path.join(process.cwd(), "public/logo.png");
export const W = 595.28, H = 841.89, M = 56;
const FONT = path.join(process.cwd(), "assets/fonts/HankenGrotesk_400Regular.ttf");
const BOLD = path.join(process.cwd(), "assets/fonts/HankenGrotesk_700Bold.ttf");

export const newPdf = (title: string, author: string) => new PDFDocument({ size: "A4", margin: M, font: FONT, info: { Title: title, Author: author }, lang: "fr-FR" });
type Doc = ReturnType<typeof newPdf>;

/** La police n'a pas d'espace fine insécable (utilisée dans « 1 800 € »). */
export const clean = (s: string) => s.replace(/\u202f/g, "\u00a0");
export const pen = (doc: Doc, size: number, o: { bold?: boolean; soft?: boolean } = {}) => doc.font(o.bold ? BOLD : FONT).fontSize(size).fillColor(o.soft ? "#6b6464" : "#191616");

export const sendPdf = (doc: Doc, filename: string) => new Response(Readable.toWeb(doc as unknown as Readable) as ReadableStream, {
  headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${filename}.pdf"`, "cache-control": "private, no-store" },
});
