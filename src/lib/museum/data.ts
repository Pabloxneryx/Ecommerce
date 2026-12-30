import "server-only";
import { cache } from "react";
import { hasDb, sql } from "@/lib/db";
import { demoArtists, demoExhibitions, demoSettings } from "./demo";
import { museumUpgrades } from "./schema.mjs";
import { finishNames, type Artist, type Exhibition, type FinishId, type MuseumSettings, type Work } from "./types";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let known = false;
/** Vrai quand les tables du musée existent. Sinon, le site public montre les expositions de démonstration. */
export const museumReady = cache(async () => {
  if (known) return true;
  if (!hasDb) return false;
  const [r] = await sql()`select to_regclass('museum_placements') is not null as ok`;
  known = Boolean(r.ok);
  return known;
});

let upgraded = false;
/** Un musée créé par une version précédente reçoit les colonnes manquantes à la première modification. */
export async function upgradeMuseum() {
  if (upgraded || !(await museumReady())) return;
  for (const s of museumUpgrades) await sql().query(s);
  upgraded = true;
}

export const getSettings = cache(async (): Promise<MuseumSettings> => {
  if (!(await museumReady())) return demoSettings;
  const [r] = await sql()`select name, intro from museum_settings where id = 1`;
  return (r as MuseumSettings | undefined) ?? demoSettings;
});

type WorkRow = { id: string; artist_id: string | null; artist_name: string | null; title: string; year: string; technique: string; width_cm: number; height_cm: number; description: string; credit: string; image: string; kind: string | null; depth_cm: number | null; model: string | null; finish: string | null };
const toWork = (r: WorkRow): Work => ({
  id: r.id, kind: r.kind === "sculpture" ? "sculpture" : "tableau", depthCm: Number(r.depth_cm ?? 0), model: r.model, finish: r.finish && Object.hasOwn(finishNames, r.finish) ? (r.finish as FinishId) : "origine",
  artistId: r.artist_id, artistName: r.artist_name, title: r.title, year: r.year, technique: r.technique,
  widthCm: Number(r.width_cm), heightCm: Number(r.height_cm), description: r.description, credit: r.credit, image: r.image,
});

type ExhibitionRow = { id: string; slug: string; kind: Exhibition["kind"]; artist_id: string | null; title: string; subtitle: string; intro: string; published: boolean; rooms: Exhibition["rooms"]; works: WorkRow[] };

/** Toutes les expositions, avec leurs salles et leurs œuvres. */
const loadExhibitions = cache(async (): Promise<Exhibition[]> => {
  if (!(await museumReady())) return demoExhibitions;
  const rows = await sql()`
    select e.id, e.slug, e.kind, e.artist_id, e.title, e.subtitle, e.intro, e.published,
      coalesce((select json_agg(json_build_object(
          'id', r.id, 'name', r.name, 'text', r.text, 'width', r.width, 'depth', r.depth, 'height', r.height,
          'environment', coalesce(to_jsonb(r)->>'environment', 'verriere'), 'wallColor', r.wall_color, 'wallColors', coalesce(to_jsonb(r)->'wall_colors', '{}'::jsonb),
          'wallMaterial', to_jsonb(r)->>'wall_material', 'wallMaterials', coalesce(to_jsonb(r)->'wall_materials', '{}'::jsonb), 'sculptures', coalesce(to_jsonb(r)->'sculptures', '[]'::jsonb),
          'frame', coalesce(to_jsonb(r)->>'frame', (select p.frame from museum_placements p where p.room_id = r.id order by p.wall, p.x limit 1), 'noir'), 'floor', r.floor, 'lighting', r.lighting, 'panelWall', r.panel_wall, 'panelX', r.panel_x,
          'placements', coalesce((select json_agg(json_build_object('workId', p.work_id, 'wall', p.wall, 'x', p.x, 'y', p.y, 'frame', p.frame) order by p.wall, p.x)
            from museum_placements p where p.room_id = r.id), '[]'::json)
        ) order by r.position, r.id) from museum_rooms r where r.exhibition_id = e.id), '[]'::json) as rooms,
      coalesce((select json_agg(json_build_object(
          'id', w.id, 'artist_id', w.artist_id, 'artist_name', a.name, 'title', w.title, 'year', w.year, 'technique', w.technique,
          'width_cm', w.width_cm, 'height_cm', w.height_cm, 'description', w.description, 'credit', w.credit, 'image', w.image,
          'kind', to_jsonb(w)->>'kind', 'depth_cm', to_jsonb(w)->'depth_cm', 'model', to_jsonb(w)->>'model', 'finish', to_jsonb(w)->>'finish'))
        from museum_works w left join museum_artists a on a.id = w.artist_id
        where w.id in (select p.work_id from museum_placements p join museum_rooms r on r.id = p.room_id where r.exhibition_id = e.id)
          or w.id::text in (select s->>'workId' from museum_rooms r, jsonb_array_elements(coalesce(to_jsonb(r)->'sculptures', '[]'::jsonb)) s where r.exhibition_id = e.id)), '[]'::json) as works
    from museum_exhibitions e order by e.position, e.created_at`;
  return (rows as ExhibitionRow[]).map((r) => {
    const works = Object.fromEntries(r.works.map((w) => [w.id, toWork(w)]));
    return {
      id: r.id, slug: r.slug, kind: r.kind, artistId: r.artist_id, title: r.title, subtitle: r.subtitle, intro: r.intro, published: r.published, works,
      // Une sculpture supprimée du fonds disparaît des salles.
      rooms: r.rooms.map((room) => ({ ...room, sculptures: room.sculptures.filter((s) => works[s.workId]) })),
    };
  });
});

export const listAllExhibitions = loadExhibitions;
export const listPublished = async () => (await loadExhibitions()).filter((e) => e.published);
export const getPublished = async (slug: string) => (await listPublished()).find((e) => e.slug === slug);
export const getExhibitionById = async (id: string) => (await loadExhibitions()).find((e) => e.id === id);

export const listArtists = cache(async (): Promise<Artist[]> => {
  if (!(await museumReady())) return demoArtists;
  return (await sql()`select id, slug, name, dates, country, bio from museum_artists order by name`) as Artist[];
});

/** Réservé à l'administration : comprend les œuvres non exposées. */
export const listWorks = cache(async (): Promise<Work[]> => {
  const rows = await sql()`
    select w.id, w.artist_id, a.name as artist_name, w.title, w.year, w.technique, w.width_cm, w.height_cm, w.description, w.credit, w.image,
      to_jsonb(w)->>'kind' as kind, (to_jsonb(w)->>'depth_cm')::real as depth_cm, to_jsonb(w)->>'model' as model, to_jsonb(w)->>'finish' as finish
    from museum_works w left join museum_artists a on a.id = w.artist_id order by w.created_at desc, w.title`;
  return (rows as WorkRow[]).map(toWork);
});

/** Œuvres visibles du public : accrochées dans au moins une exposition publiée. */
export async function exhibitedWorks(artistId: string): Promise<Work[]> {
  const works = new Map<string, Work>();
  for (const e of await listPublished()) for (const w of Object.values(e.works)) if (w.artistId === artistId) works.set(w.id, w);
  return [...works.values()].sort((a, b) => a.year.localeCompare(b.year, "fr"));
}

export async function exhibitedArtists(): Promise<Artist[]> {
  const ids = new Set((await listPublished()).flatMap((e) => Object.values(e.works).map((w) => w.artistId)));
  return (await listArtists()).filter((a) => ids.has(a.id));
}
