"use server";

import type { PoolClient } from "pg";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { q, tx, uniqueViolation } from "@/lib/db";
import { reader, type FormState } from "@/lib/form";
import { DISCIPLINES, has, slugError, STATUSES } from "@/lib/options";
import { CADRES, ENTETES, FONTS, LAYOUTS, PALETTES } from "@/lib/themes";

const MAX_WORKS = 200;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const imageIds = (f: FormData) => [...new Set(String(f.get("images") ?? "").split(",").filter((s) => UUID.test(s)))];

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
  const ids = imageIds(f).slice(0, 8);
  if (!ids.length) r.errors.images = "Ajoutez au moins une image.";
  const failed = r.fail();
  if (failed) return failed;

  const values = [u.id, title, year, technique, h, w, d, series, description, price == null ? null : Math.round(price * 100), status, f.get("visible") === "on"];
  const error = await tx(async (c: PoolClient): Promise<string | null> => {
    // Un verrou par compte : deux enregistrements simultanés ne se marchent pas dessus.
    await c.query("select 1 from users where id = $1 for update", [u.id]);
    let workId = id;
    if (id) {
      const { rowCount } = await c.query(
        `update artworks set title=$2, year=$3, technique=$4, height=$5, width=$6, depth=$7, series=$8, description=$9, price_cents=$10, status=$11, visible=$12
         where user_id=$1 and id=$13`, [...values, id]);
      if (!rowCount) return "Cette œuvre n'existe plus.";
    } else {
      const { rows: [n] } = await c.query("select count(*)::int as count, coalesce(max(position), 0) + 1 as next from artworks where user_id = $1", [u.id]);
      if (n.count >= MAX_WORKS) return `Votre site contient déjà ${MAX_WORKS} œuvres, le maximum.`;
      workId = (await c.query(
        `insert into artworks (user_id, title, year, technique, height, width, depth, series, description, price_cents, status, visible, position)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`, [...values, n.next])).rows[0].id;
    }
    const { rowCount } = await c.query(
      `update images i set artwork_id = $2, position = o.n from unnest($3::uuid[]) with ordinality as o(id, n)
       where i.id = o.id and i.user_id = $1 and (i.artwork_id is null or i.artwork_id = $2)
         and not exists (select 1 from sites s where s.portrait_id = i.id)`, [u.id, workId, ids]);
    if (!rowCount) throw new Error("Images introuvables");
    await c.query("delete from images where user_id = $1 and artwork_id = $2 and id <> all($3::uuid[])", [u.id, workId, ids]);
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
      `update sites set name=$2, slug=$3, discipline=$4, city=$5, tagline=$6, bio=$7, statement=$8, website=$9, instagram=$10, layout=$11, palette=$12, font=$13, cadre=$15, entete=$16,
         portrait_id=(select id from images where id=$14 and user_id=$1 and artwork_id is null)
       where user_id=$1`,
      [u.id, name, slug, discipline, city, tagline, bio, statement, website, instagram, layout, palette, font, portrait, cadre, entete]);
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
