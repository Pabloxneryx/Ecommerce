import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getUser } from "./auth";
import { q } from "./db";
import type { Pic, SiteFace, Work } from "./options";

export type Site = SiteFace & {
  user_id: string;
  bio: string;
  statement: string;
  website: string;
  instagram: string;
  portrait_id: string | null;
  published: boolean;
  suspended: boolean;
  /** Cotisation à jour (ou compte administrateur). */
  active: boolean;
};
export type Exhibition = { id: number; year: number; title: string; venue: string; city: string; kind: "personnelle" | "collective" };

export const pic = (id: string, width: number, height: number): Pic => ({ src: `/i/${id}/m`, large: `/i/${id}/l`, width, height });

type Row = Omit<Work, "images" | "height" | "width" | "depth"> & {
  height: string | null; width: string | null; depth: string | null;
  pics: { id: string; width: number; height: number }[];
};
const num = (s: string | null) => (s == null ? null : Number(s));
const toWork = ({ pics, ...r }: Row): Work => ({
  ...r, height: num(r.height), width: num(r.width), depth: num(r.depth),
  images: pics.map((p) => ({ id: p.id, ...pic(p.id, p.width, p.height) })),
});
const WORK = `w.id, w.title, w.year, w.technique, w.height, w.width, w.depth, w.series, w.description, w.price_cents, w.status, w.visible,
  coalesce((select json_agg(json_build_object('id', i.id, 'width', i.width, 'height', i.height) order by i.position) from images i where i.artwork_id = w.id), '[]') as pics`;

export async function getWorks(userId: string, all = false) {
  return (await q<Row>(`select ${WORK} from artworks w where w.user_id = $1 and (w.visible or $2) order by w.position, w.id`, [userId, all])).map(toWork);
}
export async function getWork(userId: string, id: number, all = false) {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const [r] = await q<Row>(`select ${WORK} from artworks w where w.user_id = $1 and w.id = $2 and (w.visible or $3)`, [userId, id, all]);
  return r ? toWork(r) : null;
}
export const getOwnSite = cache(async (userId: string) => (await q<Site>("select *, member_active(user_id) as active from sites where user_id = $1", [userId]))[0]);
export const getExhibitions = (userId: string) => q<Exhibition>("select id, year, title, venue, city, kind from exhibitions where user_id = $1 order by year desc, id desc", [userId]);
export async function getPortrait(site: Site) {
  if (!site.portrait_id) return null;
  const [i] = await q<{ id: string; width: number; height: number }>("select id, width, height from images where id = $1", [site.portrait_id]);
  return i ? { id: i.id, ...pic(i.id, i.width, i.height) } : null;
}

/** Site public d'un artiste. Un brouillon n'est visible que par son auteur. */
export const loadSite = cache(async (slug: string) => {
  const [site] = await q<Site>("select *, member_active(user_id) as active from sites where slug = $1", [slug]);
  if (!site) notFound();
  if (!site.published || site.suspended || !site.active) {
    const u = await getUser();
    if (u?.id !== site.user_id && !u?.is_admin) notFound();
  }
  // Sur un sous-domaine, les liens partent de la racine (voir proxy.ts).
  const base = (await headers()).get("x-cimaise-sub") ? "" : `/a/${slug}`;
  return { site, base };
});

const PAGE = 24;
export type ListedWork = Work & { slug: string; artist: string };
export async function exploreWorks(f: { q: string; discipline: string; dispo: boolean; page: number }) {
  const rows = await q<Row & { slug: string; artist: string }>(
    `select ${WORK}, s.slug, s.name as artist from artworks w join sites s on s.user_id = w.user_id
     where s.published and not s.suspended and member_active(s.user_id) and w.visible
       and ($1 = '' or s.discipline = $1)
       and (not $2 or w.status = 'disponible')
       and ($3 = '' or strpos(lower(concat_ws(' ', w.title, w.technique, w.series, s.name)), lower($3)) > 0)
     order by w.created_at desc, w.id desc limit $4 offset $5`,
    [f.discipline, f.dispo, f.q, PAGE + 1, (f.page - 1) * PAGE],
  );
  return { more: rows.length > PAGE, works: rows.slice(0, PAGE).map((r): ListedWork => ({ ...toWork(r), slug: r.slug, artist: r.artist })) };
}

export type ListedArtist = { slug: string; name: string; discipline: string; city: string; tagline: string; count: number; cover: Pic | null };
export async function exploreArtists(f: { q: string; discipline: string; page: number; size?: number }) {
  const size = f.size ?? PAGE;
  const rows = await q<Omit<ListedArtist, "cover"> & { cover: { id: string; width: number; height: number } | null }>(
    `select s.slug, s.name, s.discipline, s.city, s.tagline,
       (select count(*)::int from artworks w where w.user_id = s.user_id and w.visible) as count,
       (select json_build_object('id', i.id, 'width', i.width, 'height', i.height) from artworks w join images i on i.artwork_id = w.id
        where w.user_id = s.user_id and w.visible order by w.position, w.id, i.position limit 1) as cover
     from sites s where s.published and not s.suspended and member_active(s.user_id)
       and ($1 = '' or s.discipline = $1)
       and ($2 = '' or strpos(lower(concat_ws(' ', s.name, s.city, s.tagline)), lower($2)) > 0)
     order by s.created_at desc limit $3 offset $4`,
    [f.discipline, f.q, size + 1, (f.page - 1) * size],
  );
  return { more: rows.length > size, artists: rows.slice(0, size).map((r): ListedArtist => ({ ...r, cover: r.cover && pic(r.cover.id, r.cover.width, r.cover.height) })) };
}
