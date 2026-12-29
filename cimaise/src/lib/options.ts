import type { Lang } from "./i18n";
import type { Look } from "./themes";

// Listes partagées entre serveur et navigateur.
export const DISCIPLINES = ["Peinture", "Dessin", "Gravure et estampe", "Photographie", "Sculpture", "Céramique", "Collage", "Art textile", "Illustration", "Art numérique", "Installation", "Autre"];

export const STATUSES = { disponible: "Disponible", reservee: "Réservée", vendue: "Vendue", "hors-vente": "Hors vente" } as const;

export type Status = keyof typeof STATUSES;

export type Pic = { src: string; large: string; width: number; height: number };
export type Work = {
  id: number;
  title: string;
  year: string;
  technique: string;
  height: number | null;
  width: number | null;
  depth: number | null;
  series: string;
  description: string;
  price_cents: number | null;
  status: Status;
  visible: boolean;
  video_url: string;
  title_en: string;
  technique_en: string;
  description_en: string;
  images: (Pic & { id: string })[];
};
export type SiteFace = Look & { slug: string; name: string; tagline: string; discipline: string; city: string };

export const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === "string" && Object.hasOwn(o, k);

export function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}
const RESERVED = new Set(["www", "api", "admin", "app", "mail", "smtp", "ftp", "blog", "aide", "support", "contact", "cimaise", "espace", "connexion", "inscription", "moderation", "artistes", "oeuvres", "galerie", "association", "adherents", "adhesion", "boutique", "test", "webmail", "imap", "pop", "pop3", "autoconfig", "autodiscover", "static", "assets", "cdn", "statut", "status"]);
export function slugError(s: string) {
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s)) return "3 à 40 caractères : lettres sans accent, chiffres et tirets.";
  if (RESERVED.has(s)) return "Cette adresse est réservée.";
  return null;
}

export const workPath = (w: { id: number; title: string }) => `/oeuvre/${[slugify(w.title), w.id].filter(Boolean).join("-")}`;
export const formatPrice = (cents: number, lang: Lang = "fr") => new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
export function formatSize(w: Pick<Work, "height" | "width" | "depth">, lang: Lang = "fr") {
  const d = [w.height, w.width, w.depth].filter((n) => n != null).map((n) => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR"));
  return d.length ? `${d.join("\u00a0×\u00a0")}\u00a0cm` : "";
}
export const formatDate = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(d);
