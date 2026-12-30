"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { sql } from "@/lib/db";
import { museumSchema, museumUpgrades } from "@/lib/museum/schema.mjs";
import { demoArtists, demoExhibitions, demoSettings, demoWorks } from "@/lib/museum/demo";
import { getExhibitionById, listWorks, upgradeMuseum, UUID } from "@/lib/museum/data";
import { clamp, compose, newRoom, round } from "@/lib/museum/layout";
import { applyDecor, cleanDecor, decorOf, type Decor } from "@/lib/museum/environments";
import { baseNames, finishNames, frameNames, isSize, limits, roomSizes, WALLS, type FinishId, type Room, type Work } from "@/lib/museum/types";

export type FormState = { error?: string; saved?: number };
type Db = ReturnType<typeof sql>;

async function guard() {
  if (!(await isAdmin())) redirect("/admin");
  await upgradeMuseum();
  return sql();
}
const refresh = () => {
  revalidatePath("/musee", "layout");
  revalidatePath("/admin/musee", "layout");
};
const str = (form: FormData, key: string, max = 300) => String(form.get(key) ?? "").trim().slice(0, max);
const uuid = (form: FormData, key: string) => {
  const v = String(form.get(key) ?? "");
  return UUID.test(v) ? v : null;
};

async function uniqueSlug(db: Db, table: "museum_artists" | "museum_exhibitions", text: string, id: string | null) {
  const base = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "sans-titre";
  const rows = await db.query(`select slug from ${table} where slug like $1 and id is distinct from $2::uuid`, [`${base}%`, id]);
  const taken = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

const insertRoom = (db: Db, expoId: string, room: Room, position: number) => db`
  insert into museum_rooms (id, exhibition_id, position, name, text, width, depth, height, environment, wall_color, wall_colors, wall_material, wall_materials, floor, lighting, frame, panel_wall, panel_x, sculptures)
  values (${room.id}, ${expoId}, ${position}, ${room.name}, ${room.text}, ${room.width}, ${room.depth}, ${room.height}, ${room.environment}, ${room.wallColor}, ${JSON.stringify(room.wallColors)}::jsonb, ${room.wallMaterial}, ${JSON.stringify(room.wallMaterials)}::jsonb, ${room.floor}, ${room.lighting}, ${room.frame}, ${room.panelWall}, ${room.panelX}, ${JSON.stringify(room.sculptures)}::jsonb)`;

const insertPlacements = (db: Db, room: Room) => db`
  insert into museum_placements (room_id, work_id, wall, x, y, frame)
  select ${room.id}::uuid, p."workId", p.wall, p.x, p.y, p.frame
  from jsonb_to_recordset(${JSON.stringify(room.placements)}::jsonb) as p("workId" uuid, wall text, x real, y real, frame text)
  where exists (select 1 from museum_works w where w.id = p."workId")`;

/* Initialisation et réglages */

export async function initMuseum(form: FormData) {
  const db = await guard();
  const withDemo = form.get("contenu") === "demo";
  await db.transaction([...museumSchema, ...museumUpgrades].map((s) => db.query(s)));
  const [{ empty }] = await db`select not exists (select 1 from museum_works) and not exists (select 1 from museum_exhibitions) as empty`;
  const queries = [db`insert into museum_settings (id, name, intro) values (1, ${demoSettings.name}, ${demoSettings.intro}) on conflict (id) do nothing`];
  if (withDemo && empty) {
    const artistIds = new Map(demoArtists.map((a) => [a.id, randomUUID() as string]));
    const workIds = new Map(demoWorks.map((w) => [w.id, randomUUID() as string]));
    for (const a of demoArtists) queries.push(db`insert into museum_artists (id, slug, name, dates, country, bio) values (${artistIds.get(a.id)}, ${a.slug}, ${a.name}, ${a.dates}, ${a.country}, ${a.bio}) on conflict (slug) do nothing`);
    for (const w of demoWorks) queries.push(db`
      insert into museum_works (id, kind, depth_cm, model, finish, artist_id, title, year, technique, width_cm, height_cm, description, credit, image)
      values (${workIds.get(w.id)}, ${w.kind}, ${w.depthCm}, ${w.model}, ${w.finish}, (select id from museum_artists where slug = ${w.artistId}), ${w.title}, ${w.year}, ${w.technique}, ${w.widthCm}, ${w.heightCm}, ${w.description}, ${w.credit}, ${w.image})`);
    demoExhibitions.forEach((e, i) => {
      const id = randomUUID();
      queries.push(db`
        insert into museum_exhibitions (id, slug, kind, artist_id, title, subtitle, intro, published, position)
        values (${id}, ${e.slug}, ${e.kind}, (select id from museum_artists where slug = ${e.artistId}), ${e.title}, ${e.subtitle}, ${e.intro}, true, ${i})`);
      e.rooms.forEach((r, j) => {
        const room = { ...r, id: randomUUID(), placements: r.placements.map((p) => ({ ...p, workId: workIds.get(p.workId)! })), sculptures: r.sculptures.map((x) => ({ ...x, workId: workIds.get(x.workId)! })) };
        queries.push(insertRoom(db, id, room, j), insertPlacements(db, room));
      });
    });
  }
  await db.transaction(queries);
  refresh();
  redirect("/admin/musee");
}

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const db = await guard();
  const name = str(form, "name", 80);
  if (!name) return { error: "Donnez un nom au musée." };
  await db`insert into museum_settings (id, name, intro) values (1, ${name}, ${str(form, "intro", 600)}) on conflict (id) do update set name = excluded.name, intro = excluded.intro`;
  refresh();
  return { saved: Date.now() };
}

/* Artistes */

export async function saveArtist(_: FormState, form: FormData): Promise<FormState> {
  const db = await guard();
  const id = uuid(form, "id");
  const name = str(form, "name", 120);
  if (!name) return { error: "Indiquez le nom de l'artiste." };
  const [dates, country, bio] = [str(form, "dates", 60), str(form, "country", 60), str(form, "bio", 5000)];
  // L'adresse publique ne change pas quand on renomme : les liens déjà partagés restent valides.
  if (id) await db`update museum_artists set name = ${name}, dates = ${dates}, country = ${country}, bio = ${bio} where id = ${id}`;
  else await db`insert into museum_artists (slug, name, dates, country, bio) values (${await uniqueSlug(db, "museum_artists", name, null)}, ${name}, ${dates}, ${country}, ${bio})`;
  refresh();
  redirect("/admin/musee/artistes");
}

export async function deleteArtist(form: FormData) {
  const db = await guard();
  const id = uuid(form, "id");
  if (id) await db`delete from museum_artists where id = ${id}`;
  refresh();
  redirect("/admin/musee/artistes");
}

/* Œuvres */

const number = (form: FormData, key: string) => Number(String(form.get(key) ?? "").replace(",", "."));
const validImage = (v: string) => UUID.test(v) || demoWorks.some((w) => w.image === v);

const validModel = (v: string) => UUID.test(v) || demoWorks.some((w) => w.model === v);

export async function saveWork(_: FormState, form: FormData): Promise<FormState> {
  const db = await guard();
  const id = uuid(form, "id");
  const sculpture = form.get("kind") === "sculpture";
  const title = str(form, "title");
  const image = String(form.get("image") ?? "");
  const model = sculpture ? String(form.get("model") ?? "") : null;
  const [w, h, d] = [number(form, "widthCm"), number(form, "heightCm"), sculpture ? number(form, "depthCm") : 0];
  if (model !== null && !validModel(model)) return { error: "Ajoutez le fichier 3D de la sculpture." };
  if (!validImage(image)) return { error: "Ajoutez une image de l'œuvre." };
  if (!title) return { error: "Indiquez le titre de l'œuvre." };
  if (sculpture ? !(h >= 1 && h <= 900 && w > 0 && w <= 1500 && d > 0 && d <= 1500) : !(w >= 2 && w <= 1000 && h >= 2 && h <= 600)) {
    return { error: sculpture ? "Vérifiez la hauteur : de 1 à 900 cm, et 15 m au plus en largeur et en profondeur." : "Vérifiez les dimensions : de 2 à 600 cm de haut et de 2 à 1000 cm de large." };
  }
  const chosen = String(form.get("finish") ?? "");
  const finish: FinishId = Object.hasOwn(finishNames, chosen) ? (chosen as FinishId) : "origine";
  const [artist, year, technique, description, credit] = [uuid(form, "artistId"), str(form, "year", 60), str(form, "technique", 200), str(form, "description", 5000), str(form, "credit")];
  if (id) await db`update museum_works set artist_id = ${artist}, title = ${title}, year = ${year}, technique = ${technique}, width_cm = ${w}, height_cm = ${h}, depth_cm = ${d}, model = ${model}, finish = ${finish}, description = ${description}, credit = ${credit}, image = ${image} where id = ${id} and kind = ${sculpture ? "sculpture" : "tableau"}`;
  else await db`insert into museum_works (kind, artist_id, title, year, technique, width_cm, height_cm, depth_cm, model, finish, description, credit, image) values (${sculpture ? "sculpture" : "tableau"}, ${artist}, ${title}, ${year}, ${technique}, ${w}, ${h}, ${d}, ${model}, ${finish}, ${description}, ${credit}, ${image})`;
  await cleanFiles(db);
  refresh();
  redirect("/admin/musee/oeuvres");
}

/** Ajout par lot : une fiche par image, à compléter ensuite. */
export async function addWorks(artistId: string, items: { image: string; title: string; ratio: number }[]) {
  const db = await guard();
  const artist = UUID.test(artistId) ? artistId : null;
  const valid = items.slice(0, 60).filter((i) => UUID.test(i.image) && i.ratio > 0.05 && i.ratio < 20);
  if (valid.length) {
    await db.transaction(valid.map((i) => {
      // Sans dimensions connues : 60 cm sur le plus grand côté.
      const [w, h] = i.ratio >= 1 ? [60, 60 / i.ratio] : [60 * i.ratio, 60];
      return db`insert into museum_works (artist_id, title, width_cm, height_cm, image) values (${artist}, ${String(i.title).slice(0, 300) || "Sans titre"}, ${Math.max(2, Math.round(w * 10) / 10)}, ${Math.max(2, Math.round(h * 10) / 10)}, ${i.image})`;
    }));
  }
  refresh();
}

export async function deleteWork(form: FormData) {
  const db = await guard();
  const id = uuid(form, "id");
  if (id) await db`delete from museum_works where id = ${id}`;
  await cleanFiles(db);
  refresh();
  redirect("/admin/musee/oeuvres");
}

// Le délai d'un jour protège les fichiers envoyés dont la fiche n'est pas encore enregistrée.
const cleanFiles = (db: Db) => db.transaction([
  db`delete from museum_images i where i.created_at < now() - interval '1 day' and not exists (select 1 from museum_works w where w.image = i.id::text)`,
  db`delete from museum_models m where m.created_at < now() - interval '1 day' and not exists (select 1 from museum_works w where w.model = m.id::text)`,
]);

/* Expositions */

export async function saveExhibition(_: FormState, form: FormData): Promise<FormState> {
  const db = await guard();
  const id = uuid(form, "id");
  const title = str(form, "title", 160);
  const kind = form.get("kind") === "artiste" ? "artiste" : "selection";
  const artist = kind === "artiste" ? uuid(form, "artistId") : null;
  if (!title) return { error: "Donnez un titre à l'exposition." };
  if (kind === "artiste" && !artist) return { error: "Choisissez l'artiste de cette exposition." };
  const [subtitle, intro] = [str(form, "subtitle", 200), str(form, "intro", 5000)];
  if (id) {
    await db`update museum_exhibitions set title = ${title}, kind = ${kind}, artist_id = ${artist}, subtitle = ${subtitle}, intro = ${intro} where id = ${id}`;
    refresh();
    return { saved: Date.now() };
  }
  const newId = randomUUID();
  let decor: Partial<Decor> = {};
  try { decor = cleanDecor(JSON.parse(String(form.get("decor") ?? "{}"))); } catch { /* décor illisible : réglages par défaut */ }
  const chosen = form.get("size");
  const size = isSize(chosen) ? roomSizes[chosen] : undefined;
  const rooms = kind === "artiste" ? compose((await listWorks()).filter((w) => w.artistId === artist).sort((a, b) => a.year.localeCompare(b.year, "fr")), randomUUID, decor, size) : [{ ...applyDecor(newRoom(randomUUID(), "Salle 1"), decor), ...(size && { width: size.width, depth: size.depth, height: size.height }) }];
  const slug = await uniqueSlug(db, "museum_exhibitions", title, null);
  await db.transaction([
    db`insert into museum_exhibitions (id, slug, kind, artist_id, title, subtitle, intro, position) values (${newId}, ${slug}, ${kind}, ${artist}, ${title}, ${subtitle}, ${intro}, (select coalesce(max(position), -1) + 1 from museum_exhibitions))`,
    ...rooms.flatMap((r, i) => [insertRoom(db, newId, r, i), insertPlacements(db, r)]),
  ]);
  refresh();
  redirect(`/admin/musee/expositions/${newId}`);
}

export async function setPublished(form: FormData) {
  const db = await guard();
  const id = uuid(form, "id");
  if (id) await db`update museum_exhibitions set published = ${form.get("published") === "1"} where id = ${id}`;
  refresh();
}

export async function deleteExhibition(form: FormData) {
  const db = await guard();
  const id = uuid(form, "id");
  if (id) await db`delete from museum_exhibitions where id = ${id}`;
  refresh();
  redirect("/admin/musee");
}

function swap<T extends { id: string }>(rows: T[], id: string, delta: number) {
  const ids = rows.map((r) => r.id);
  const i = ids.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  return ids;
}

export async function moveExhibition(form: FormData) {
  const db = await guard();
  const rows = (await db`select id from museum_exhibitions order by position, created_at`) as { id: string }[];
  await db.transaction(swap(rows, String(form.get("id")), form.get("dir") === "up" ? -1 : 1).map((id, i) => db`update museum_exhibitions set position = ${i} where id = ${id}`));
  refresh();
}

/** Remplace toutes les salles par un accrochage automatique des œuvres choisies, dans l'ordre donné. */
export async function composeExhibition(expoId: string, workIds: string[], format = "") {
  const db = await guard();
  if (!UUID.test(expoId)) return;
  // Les nouvelles salles reprennent le décor déjà choisi.
  const first = (await getExhibitionById(expoId))?.rooms[0];
  const works = new Map((await listWorks()).map((w) => [w.id, w]));
  const rooms = compose([...new Set(workIds)].map((id) => works.get(id)).filter((w): w is Work => Boolean(w)), randomUUID, first && decorOf(first), isSize(format) ? roomSizes[format] : undefined);
  await db.transaction([
    db`delete from museum_rooms where exhibition_id = ${expoId}`,
    ...rooms.flatMap((r, i) => [insertRoom(db, expoId, r, i), insertPlacements(db, r)]),
  ]);
  refresh();
}

/* Salles */

export async function addRoom(form: FormData) {
  const db = await guard();
  const expo = await getExhibitionById(String(form.get("id")));
  if (!expo) return;
  const last = expo.rooms.at(-1);
  const room = { ...newRoom(randomUUID(), `Salle ${expo.rooms.length + 1}`), ...(last && { ...decorOf(last), height: last.height }) };
  const format = form.get("size");
  if (isSize(format)) ({ width: room.width, depth: room.depth, height: room.height } = roomSizes[format]);
  await insertRoom(db, expo.id, room, expo.rooms.length);
  refresh();
  redirect(`/admin/musee/expositions/${expo.id}/salles/${room.id}`);
}

export async function moveRoom(form: FormData) {
  const db = await guard();
  const expo = await getExhibitionById(String(form.get("id")));
  if (!expo) return;
  await db.transaction(swap(expo.rooms, String(form.get("roomId")), form.get("dir") === "up" ? -1 : 1).map((id, i) => db`update museum_rooms set position = ${i} where id = ${id}`));
  refresh();
}

export async function deleteRoom(form: FormData) {
  const db = await guard();
  const [id, roomId] = [uuid(form, "id"), uuid(form, "roomId")];
  if (!id || !roomId) return;
  await db`delete from museum_rooms where id = ${roomId} and exhibition_id = ${id}`;
  refresh();
  redirect(`/admin/musee/expositions/${id}`);
}

/** Applique les réglages choisis à toutes les salles. L'accrochage n'est pas modifié. */
export async function setDecor(expoId: string, input: Partial<Decor>): Promise<FormState> {
  const db = await guard();
  const decor = cleanDecor(input);
  const expo = UUID.test(expoId) ? await getExhibitionById(expoId) : undefined;
  if (!expo) return { error: "Exposition introuvable." };
  if (!expo.rooms.length) return { error: "Ajoutez d'abord une salle." };
  await db.transaction([
    ...expo.rooms.map((r) => applyDecor(r, decor)).map((r) => db`
      update museum_rooms set environment = ${r.environment}, wall_color = ${r.wallColor}, wall_colors = ${JSON.stringify(r.wallColors)}::jsonb, wall_material = ${r.wallMaterial}, wall_materials = ${JSON.stringify(r.wallMaterials)}::jsonb, floor = ${r.floor}, lighting = ${r.lighting}, frame = ${r.frame}, height = ${r.height} where id = ${r.id}`),
    ...(decor.frame ? [db`update museum_placements set frame = ${decor.frame} where room_id in (select id from museum_rooms where exhibition_id = ${expoId})`] : []),
  ]);
  refresh();
  return { saved: Date.now() };
}

export async function saveRoom(expoId: string, input: Room): Promise<FormState> {
  const db = await guard();
  if (!UUID.test(expoId) || !UUID.test(input?.id ?? "")) return { error: "Salle introuvable." };
  const num = (v: unknown, [lo, hi]: readonly [number, number], or: number) => (Number.isFinite(v) ? clamp(v as number, lo, hi) : or);
  const room: Room = {
    ...decorOf(newRoom(input.id, "")),
    ...cleanDecor(input),
    id: input.id,
    name: String(input.name ?? "").trim().slice(0, 120) || "Salle",
    text: String(input.text ?? "").trim().slice(0, 700),
    width: num(input.width, limits.width, 9),
    depth: num(input.depth, limits.depth, 10),
    height: num(input.height, limits.height, 4.2),
    panelWall: input.panelWall && WALLS.includes(input.panelWall) ? input.panelWall : null,
    panelX: num(input.panelX, [0, limits.depth[1]], 1.5),
    placements: (Array.isArray(input.placements) ? input.placements : [])
      .filter((p, i, all) => UUID.test(p.workId) && WALLS.includes(p.wall) && p.frame in frameNames && all.findIndex((q) => q.workId === p.workId) === i)
      .slice(0, 80)
      .map((p) => ({ workId: p.workId, wall: p.wall, frame: p.frame, x: num(p.x, [0, limits.depth[1]], 1), y: num(p.y, [0, limits.height[1]], 1.55) })),
    sculptures: (Array.isArray(input.sculptures) ? input.sculptures : [])
      .filter((x, i, all) => UUID.test(x.workId) && Object.hasOwn(baseNames, x.base) && all.findIndex((q) => q.workId === x.workId) === i)
      .slice(0, 30)
      .map((x) => ({ workId: x.workId, base: x.base, baseHeight: round(num(x.baseHeight, limits.base, 0.9)), turn: Math.round(num(x.turn, [-360, 720], 0) + 360) % 360, x: round(num(x.x, [-limits.width[1] / 2, limits.width[1] / 2], 0)), z: round(num(x.z, [-limits.depth[1] / 2, limits.depth[1] / 2], 0)) })),
  };
  const owned = await db`select 1 from museum_rooms where id = ${room.id} and exhibition_id = ${expoId}`;
  if (!owned.length) return { error: "Cette salle a été supprimée." };
  await db.transaction([
    db`update museum_rooms set name = ${room.name}, text = ${room.text}, width = ${room.width}, depth = ${room.depth}, height = ${room.height}, environment = ${room.environment}, wall_color = ${room.wallColor}, wall_colors = ${JSON.stringify(room.wallColors)}::jsonb, wall_material = ${room.wallMaterial}, wall_materials = ${JSON.stringify(room.wallMaterials)}::jsonb, sculptures = ${JSON.stringify(room.sculptures)}::jsonb, floor = ${room.floor}, lighting = ${room.lighting}, frame = ${room.frame}, panel_wall = ${room.panelWall}, panel_x = ${room.panelX} where id = ${room.id}`,
    db`delete from museum_placements where room_id = ${room.id}`,
    insertPlacements(db, room),
  ]);
  refresh();
  return { saved: Date.now() };
}
