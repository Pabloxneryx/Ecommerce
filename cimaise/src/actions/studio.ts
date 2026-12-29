"use server";

import crypto from "node:crypto";
import type { PoolClient } from "pg";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { q, tx, uniqueViolation } from "@/lib/db";
import { reader, type FormState } from "@/lib/form";
import { getOwnSite, getWork } from "@/lib/data";
import { EVENT_KINDS } from "@/lib/i18n";
import { mailWorks, sendMails } from "@/lib/mail";
import { siteUrl, config } from "@/lib/config";
import { parseVideo } from "@/lib/video";
import { DISCIPLINES, formatSize, has, slugError, STATUSES } from "@/lib/options";
import { CADRES, ENTETES, FONTS, LAYOUTS, PALETTES } from "@/lib/themes";

const MAX_WORKS = 200;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const imageIds = (f: FormData) => [...new Set(String(f.get("images") ?? "").split(",").filter((s) => UUID.test(s)))];

/** Rattache des images déjà envoyées à une œuvre ou à une actualité, dans l'ordre, et supprime celles qui ont été retirées. */
async function attach(c: PoolClient, userId: string, column: "artwork_id" | "post_id", parent: number, ids: string[]) {
  const other = column === "artwork_id" ? "post_id" : "artwork_id";
  const { rowCount } = await c.query(
    `update images i set ${column} = $2, position = o.n from unnest($3::uuid[]) with ordinality as o(id, n)
     where i.id = o.id and i.user_id = $1 and i.${other} is null and (i.${column} is null or i.${column} = $2)
       and not exists (select 1 from sites s where s.portrait_id = i.id)`, [userId, parent, ids]);
  await c.query(`delete from images where user_id = $1 and ${column} = $2 and id <> all($3::uuid[])`, [userId, parent, ids]);
  return rowCount ?? 0;
}

function video(r: ReturnType<typeof reader>) {
  const v = r.text("video_url", 300);
  if (v && !parseVideo(v)) r.errors.video_url = "Collez le lien d'une vidéo YouTube ou Vimeo.";
  return v;
}

export async function saveWork(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const id = Number(r.raw("id")) || null;
  const title = r.text("title", 160, "Donnez un titre (ou « Sans titre »).");
  const year = r.text("year", 20);
  const technique = r.text("technique", 160);
  const series = r.text("series", 80);
  const description = r.text("description", 4000);
  const [h, w, d] = ["height", "width", "depth"].map((k) => r.number(k, 99999));
  const price = r.number("price", 10_000_000);
  const status = r.raw("status");
  if (!has(STATUSES, status)) r.errors.status = "Choisissez un état.";
  const titleEn = r.text("title_en", 160);
  const techniqueEn = r.text("technique_en", 160);
  const descriptionEn = r.text("description_en", 4000);
  const videoUrl = video(r);
  const ids = imageIds(f).slice(0, 8);
  if (!ids.length) r.errors.images = "Ajoutez au moins une image.";
  const failed = r.fail();
  if (failed) return failed;

  const values = [u.id, title, year, technique, h, w, d, series, description, price == null ? null : Math.round(price * 100), status, f.get("visible") === "on", titleEn, techniqueEn, descriptionEn, videoUrl];
  const error = await tx(async (c: PoolClient): Promise<string | null> => {
    // Un verrou par compte : deux enregistrements simultanés ne se marchent pas dessus.
    await c.query("select 1 from users where id = $1 for update", [u.id]);
    let workId = id;
    if (id) {
      const { rowCount } = await c.query(
        `update artworks set title=$2, year=$3, technique=$4, height=$5, width=$6, depth=$7, series=$8, description=$9, price_cents=$10, status=$11, visible=$12, title_en=$13, technique_en=$14, description_en=$15, video_url=$16
         where user_id=$1 and id=$17`, [...values, id]);
      if (!rowCount) return "Cette œuvre n'existe plus.";
    } else {
      const { rows: [n] } = await c.query("select count(*)::int as count, coalesce(max(position), 0) + 1 as next from artworks where user_id = $1", [u.id]);
      if (n.count >= MAX_WORKS) return `Votre site contient déjà ${MAX_WORKS} œuvres, le maximum.`;
      workId = (await c.query(
        `insert into artworks (user_id, title, year, technique, height, width, depth, series, description, price_cents, status, visible, title_en, technique_en, description_en, video_url, position)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id`, [...values, n.next])).rows[0].id;
    }
    if (!(await attach(c, u.id, "artwork_id", workId!, ids))) throw new Error("Images introuvables");
    return null;
  }).catch((e) => {
    if (e.message === "Images introuvables") return "Les images ont expiré. Ajoutez-les à nouveau.";
    throw e;
  });
  if (error) return { error };
  redirect("/espace");
}

export async function deleteWork(f: FormData) {
  const u = await requireUser();
  await q("delete from artworks where user_id = $1 and id = $2", [u.id, Number(f.get("id")) || 0]);
  redirect("/espace");
}

export async function moveWork(f: FormData) {
  const u = await requireUser();
  const id = Number(f.get("id"));
  const step = f.get("dir") === "up" ? -1 : 1;
  await tx(async (c) => {
    await c.query("select 1 from users where id = $1 for update", [u.id]);
    const ids: number[] = (await c.query("select id from artworks where user_id = $1 order by position, id", [u.id])).rows.map((r) => r.id);
    const i = ids.indexOf(id);
    if (i < 0 || !ids[i + step]) return;
    [ids[i], ids[i + step]] = [ids[i + step], ids[i]];
    await c.query("update artworks a set position = o.n from unnest($2::int[]) with ordinality as o(id, n) where a.id = o.id and a.user_id = $1", [u.id, ids]);
  });
  refresh();
}

function httpUrl(v: string) {
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

export async function saveSite(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const name = r.text("name", 80, "Indiquez votre nom d'artiste.");
  const slug = r.raw("slug").toLowerCase();
  const bad = slugError(slug);
  if (bad) r.errors.slug = bad;
  const discipline = r.raw("discipline");
  if (!DISCIPLINES.includes(discipline)) r.errors.discipline = "Choisissez une discipline.";
  const city = r.text("city", 80);
  const tagline = r.text("tagline", 160);
  const bio = r.text("bio", 5000);
  const statement = r.text("statement", 5000);
  const taglineEn = r.text("tagline_en", 160);
  const bioEn = r.text("bio_en", 5000);
  const statementEn = r.text("statement_en", 5000);
  const videoUrl = video(r);
  let website = r.text("website", 300);
  if (website) {
    const url = httpUrl(website);
    if (url) website = url;
    else r.errors.website = "Adresse invalide.";
  }
  const instagram = r.raw("instagram").replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
  if (instagram && !/^[\w.]{1,30}$/.test(instagram)) r.errors.instagram = "Identifiant invalide.";
  const [layout, palette, font, cadre, entete] = ["layout", "palette", "font", "cadre", "entete"].map(r.raw);
  if (!has(LAYOUTS, layout) || !has(PALETTES, palette) || !has(FONTS, font) || !has(CADRES, cadre) || !has(ENTETES, entete)) return { error: "Choix de mise en page invalide." };
  const failed = r.fail();
  if (failed) return failed;

  const portrait = imageIds(f)[0] ?? null;
  try {
    await q(
      `update sites set name=$2, slug=$3, discipline=$4, city=$5, tagline=$6, bio=$7, statement=$8, website=$9, instagram=$10, layout=$11, palette=$12, font=$13, cadre=$15, entete=$16, english=$17, tagline_en=$18, bio_en=$19, statement_en=$20, video_url=$21,
         portrait_id=(select id from images where id=$14 and user_id=$1 and artwork_id is null and post_id is null)
       where user_id=$1`,
      [u.id, name, slug, discipline, city, tagline, bio, statement, website, instagram, layout, palette, font, portrait, cadre, entete, f.get("english") === "on", taglineEn, bioEn, statementEn, videoUrl]);
  } catch (e) {
    if (uniqueViolation(e) === "sites_slug_key") return { error: "Vérifiez les champs signalés.", fields: { slug: "Cette adresse est déjà prise." } };
    throw e;
  }
  refresh();
  return { ok: "Modifications enregistrées." };
}

export async function setPublished(f: FormData) {
  const u = await requireUser();
  await q("update sites set published = $2 where user_id = $1", [u.id, f.get("published") === "1"]);
  refresh();
}

export async function addExhibition(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const year = Number(r.raw("year"));
  if (!Number.isInteger(year) || year < 1900 || year > 2100) r.errors.year = "Année invalide.";
  const title = r.text("title", 160, "Indiquez le titre de l'exposition.");
  const venue = r.text("venue", 160);
  const city = r.text("city", 80);
  const kind = r.raw("kind") === "personnelle" ? "personnelle" : "collective";
  const failed = r.fail();
  if (failed) return failed;
  const rows = await q(
    `insert into exhibitions (user_id, year, title, venue, city, kind) select $1,$2,$3,$4,$5,$6
     where (select count(*) from exhibitions where user_id = $1) < 200 returning id`, [u.id, year, title, venue, city, kind]);
  if (!rows.length) return { error: "Votre parcours compte déjà 200 expositions, le maximum." };
  refresh();
  return { ok: "Exposition ajoutée." };
}

export async function deleteExhibition(f: FormData) {
  const u = await requireUser();
  await q("delete from exhibitions where user_id = $1 and id = $2", [u.id, Number(f.get("id")) || 0]);
  refresh();
}

export async function toggleRead(f: FormData) {
  const u = await requireUser();
  await q("update messages set read = not read where user_id = $1 and id = $2", [u.id, Number(f.get("id")) || 0]);
  refresh();
}

export async function deleteMessage(f: FormData) {
  const u = await requireUser();
  await q("delete from messages where user_id = $1 and id = $2", [u.id, Number(f.get("id")) || 0]);
  refresh();
}

export async function savePost(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const id = Number(r.raw("id")) || null;
  const title = r.text("title", 160, "Donnez un titre.");
  const body = r.text("body", 10000);
  const videoUrl = video(r);
  const ids = imageIds(f).slice(0, 6);
  const visible = f.get("visible") === "on";
  const notify = f.get("notify") === "on";
  const site = await getOwnSite(u.id);
  if (notify && !visible) r.errors.notify = "Pour l'envoyer, montrez aussi l'actualité sur votre site.";
  else if (notify && (!site.published || site.suspended || !site.active)) r.errors.notify = "Mettez d'abord votre site en ligne : le message contient un lien vers cette actualité.";
  const failed = r.fail();
  if (failed) return failed;

  const postId = await tx(async (c) => {
    await c.query("select 1 from users where id = $1 for update", [u.id]);
    const { rows: [p] } = id
      ? await c.query("update posts set title=$3, body=$4, video_url=$5, visible=$6 where user_id=$1 and id=$2 returning id", [u.id, id, title, body, videoUrl, visible])
      : await c.query("insert into posts (user_id, title, body, video_url, visible) select $1,$2,$3,$4,$5 where (select count(*) from posts where user_id=$1) < 200 returning id", [u.id, title, body, videoUrl, visible]);
    if (p) await attach(c, u.id, "post_id", p.id, ids);
    return p?.id as number | undefined;
  });
  if (!postId) return { error: id ? "Cette actualité n'existe plus." : "Vous avez déjà 200 actualités, le maximum." };
  if (notify && mailWorks) {
    // L'envoi est réservé avant de partir : un double clic n'envoie pas deux fois.
    const [mine] = await q("update posts set sent_at = now() where id = $1 and user_id = $2 and sent_at is null returning id", [postId, u.id]);
    if (mine) {
      const followers = await q<{ email: string; token: string }>("select email, token from followers where user_id = $1 and confirmed", [u.id]);
      const sent = await sendMails(followers.map((x) => {
        const stop = `${config.url}/suivre?jeton=${x.token}&fin=1`;
        return {
          to: x.email, subject: `${site.name} : ${title}`,
          text: `${title}\n\n${body}\n\n${siteUrl(site.slug)}/actualites/${postId}\n\n--\nVous suivez ${site.name} sur ${config.name}. Se désinscrire : ${stop}`,
          headers: { "List-Unsubscribe": `<${config.url}/api/desabonnement?jeton=${x.token}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        };
      }));
      if (followers.length && !sent) {
        await q("update posts set sent_at = null where id = $1", [postId]);
        redirect(`/espace/actualites/${postId}?envoi=echec`);
      }
    }
  }
  redirect("/espace/actualites");
}

export async function deletePost(f: FormData) {
  const u = await requireUser();
  await q("delete from posts where user_id = $1 and id = $2", [u.id, Number(f.get("id")) || 0]);
  redirect("/espace/actualites");
}

const realDay = (v: string) => { const d = new Date(`${v}T12:00:00Z`); return /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(+d) && d.toISOString().startsWith(v); };

export async function addEvent(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const kind = r.raw("kind");
  if (!has(EVENT_KINDS, kind)) r.errors.kind = "Choisissez un type.";
  const title = r.text("title", 160, "Donnez un titre.");
  const starts = r.raw("starts");
  const ends = r.raw("ends") || starts;
  if (!realDay(starts)) r.errors.starts = "Indiquez une date valide.";
  if (ends && !realDay(ends)) r.errors.ends = "Date invalide.";
  else if (ends < starts) r.errors.ends = "La fin précède le début.";
  const hours = r.text("hours", 80);
  const venue = r.text("venue", 160);
  const city = r.text("city", 80);
  const description = r.text("description", 2000);
  let url = r.text("url", 300);
  if (url) {
    const ok = httpUrl(url);
    if (ok) url = ok;
    else r.errors.url = "Adresse invalide.";
  }
  const failed = r.fail();
  if (failed) return failed;
  const owner = u.is_admin && f.get("association") === "on" ? null : u.id;
  const rows = await q(
    `insert into events (user_id, kind, title, starts, ends, hours, venue, city, url, description) select $1::uuid,$2,$3,$4::date,$5::date,$6,$7,$8,$9,$10
     where (select count(*) from events where user_id is not distinct from $1::uuid) < 300 returning id`, [owner, kind, title, starts, ends, hours, venue, city, url, description]);
  if (!rows.length) return { error: "Votre agenda compte déjà 300 dates, le maximum." };
  refresh();
  return { ok: "Date ajoutée." };
}

export async function deleteEvent(f: FormData) {
  const u = await requireUser();
  await q("delete from events where id = $1 and (user_id = $2 or (user_id is null and $3))", [Number(f.get("id")) || 0, u.id, u.is_admin]);
  refresh();
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Sans I, O, 0 ni 1, qui se confondent.
const newCode = () => Array.from({ length: 12 }, (_, i) => (i && i % 4 === 0 ? "-" : "") + LETTERS[crypto.randomInt(32)]).join("");

export async function issueCertificate(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const [work, site] = await Promise.all([getWork(u.id, Number(r.raw("work")), true), getOwnSite(u.id)]);
  if (!work) r.errors.work = "Choisissez une œuvre.";
  const artist = r.text("artist", 120, "Indiquez votre nom.");
  const edition = r.text("edition", 40);
  const signature = r.text("signature", 120);
  const owner = r.text("owner", 120);
  const place = r.text("place", 80, "Indiquez le lieu.");
  const issued = r.raw("issued");
  if (!realDay(issued)) r.errors.issued = "Indiquez une date valide.";
  const failed = r.fail();
  if (failed) return failed;
  if (!site.active || site.suspended) return { error: "Vous pourrez établir de nouveaux certificats quand votre site sera de nouveau actif." };

  const taken = await q<{ edition: string }>("select edition from certificates where artwork_id = $1 and revoked_at is null", [work!.id]);
  if (taken.some((c) => c.edition.toLowerCase() === edition.toLowerCase())) return { error: "Vérifiez les champs signalés.", fields: { edition: edition ? "Cet exemplaire a déjà un certificat. Annulez-le d'abord pour le remplacer." : "Cette œuvre a déjà un certificat. Annulez-le d'abord, ou indiquez un numéro d'exemplaire." } };
  if (taken.some((c) => !c.edition !== !edition)) return { error: "Vérifiez les champs signalés.", fields: { edition: edition ? "Cette œuvre a déjà un certificat de pièce unique." : "D'autres exemplaires ont un certificat : indiquez le numéro de celui-ci." } };
  try {
    const [row] = await q<{ id: number }>(
      `insert into certificates (code, user_id, artwork_id, artist, title, technique, size, year, edition, signature, owner, place, issued, image)
       select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::date, (select medium from images where artwork_id = $3 order by position limit 1)
       where (select count(*) from certificates where user_id = $2) < 2000 returning id`,
      [newCode(), u.id, work!.id, artist, work!.title, work!.technique, formatSize(work!), String(work!.year ?? ""), edition, signature, owner, place, issued]);
    if (!row) return { error: "Vous avez déjà 2 000 certificats, le maximum." };
  } catch (e) {
    if (uniqueViolation(e) === "certificates_edition_key") return { error: "Cet exemplaire vient de recevoir un certificat." };
    throw e;
  }
  refresh();
  return { ok: "Certificat établi. Téléchargez-le, imprimez-le et signez-le à la main." };
}

export async function revokeCertificate(f: FormData) {
  const u = await requireUser();
  await q("update certificates set revoked_at = now() where id = $1 and user_id = $2 and revoked_at is null", [Number(f.get("id")) || 0, u.id]);
  refresh();
}
