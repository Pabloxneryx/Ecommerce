// Géométrie des salles : fonctions pures partagées par le site, l'éditeur et le moteur 3D.
import { applyDecor, type Decor } from "./environments";
import { WALLS, limits, type Exhibition, type FrameId, type Placement, type Room, type WallId, type Work } from "./types";

export const DOOR_WIDTH = 2.4;
export const DOOR_HEIGHT = 2.8;
export const PANEL = { width: 1.5, height: 1.5, y: 1.6 };
export const EYE_LINE = 1.55;
const frameScale: Record<FrameId, number> = { noir: 1, blanc: 1, bois: 1, noyer: 1, or: 1.4, baroque: 2.3, argent: 1.4, caisse: 0.9, passe: 2.4, aucun: 0 };
/** Largeur du cadre en mètres : plus fin autour des petits formats. */
export const frameWidth = (work: Pick<Work, "widthCm" | "heightCm">, frame: FrameId) =>
  clamp(Math.min(work.widthCm, work.heightCm) * 0.0007, 0.018, 0.055) * frameScale[frame];
const DOOR_MARGIN = 0.25;
const EDGE = 0.2;

export type Doors = { south: boolean; north: boolean };
export const doorsOf = (index: number, count: number): Doors => ({ south: index > 0, north: index < count - 1 });

export const wallLength = (room: Pick<Room, "width" | "depth">, wall: WallId) => (wall === "N" || wall === "S" ? room.width : room.depth);

/** Portion de mur occupée par un passage, ou null. */
export function doorSpan(room: Pick<Room, "width">, wall: WallId, doors: Doors): [number, number] | null {
  if ((wall === "N" && doors.north) || (wall === "S" && doors.south)) {
    const c = room.width / 2;
    return [c - DOOR_WIDTH / 2, c + DOOR_WIDTH / 2];
  }
  return null;
}

export type Item = { key: string; x: number; y: number; w: number; h: number };

/** Encombrement réel, cadre compris (en mètres). */
export function workSize(work: Work, frame: FrameId) {
  const f = frameWidth(work, frame) * 2;
  return { w: work.widthCm / 100 + f, h: work.heightCm / 100 + f };
}

export function itemsOnWall(room: Room, wall: WallId, works: Record<string, Work>): Item[] {
  const items: Item[] = room.placements
    .filter((p) => p.wall === wall && works[p.workId])
    .map((p) => ({ key: p.workId, x: p.x, y: p.y, ...workSize(works[p.workId], p.frame) }));
  if (room.panelWall === wall) items.push({ key: "panel", x: room.panelX, y: PANEL.y, w: PANEL.width, h: PANEL.height });
  return items.sort((a, b) => a.x - b.x);
}

/** Clés des éléments qui se chevauchent, dépassent du mur ou masquent un passage. */
export function conflicts(room: Room, wall: WallId, works: Record<string, Work>, doors: Doors): Set<string> {
  const items = itemsOnWall(room, wall, works);
  const len = wallLength(room, wall);
  const door = doorSpan(room, wall, doors);
  const bad = new Set<string>();
  items.forEach((a, i) => {
    if (a.x - a.w / 2 < -0.001 || a.x + a.w / 2 > len + 0.001 || a.y - a.h / 2 < 0 || a.y + a.h / 2 > room.height) bad.add(a.key);
    if (door && a.x + a.w / 2 > door[0] && a.x - a.w / 2 < door[1] && a.y - a.h / 2 < DOOR_HEIGHT) bad.add(a.key);
    for (const b of items.slice(i + 1)) {
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) { bad.add(a.key); bad.add(b.key); }
    }
  });
  return bad;
}

type Segment = { wall: WallId; from: number; to: number };

function segments(room: Room, doors: Doors, walls: WallId[]): Segment[] {
  return walls.flatMap((wall) => {
    const len = wallLength(room, wall);
    const door = doorSpan(room, wall, doors);
    if (!door) return [{ wall, from: EDGE, to: len - EDGE }];
    return [
      { wall, from: EDGE, to: door[0] - DOOR_MARGIN },
      { wall, from: door[1] + DOOR_MARGIN, to: len - EDGE },
    ];
  });
}

export const hangHeight = (h: number) => Math.max(EYE_LINE, h / 2 + 0.45);

/** Répartit les œuvres sur les murs dans le sens de visite. `rest` : celles qui n'ont pas trouvé de place. */
export function autoHang(room: Room, works: Work[], doors: Doors, frames: Record<string, FrameId> = {}): { room: Room; rest: Work[] } {
  const attempt = (walls: WallId[], gap: number) => {
    const segs = segments(room, doors, walls);
    const items = works.map((work) => {
      const frame = frames[work.id] ?? "noir";
      return { work: work as Work | null, frame, ...workSize(work, frame) };
    });
    if (room.panelWall) items.unshift({ work: null, frame: "aucun", w: PANEL.width, h: PANEL.height });
    // Découpage optimal de la suite d'œuvres entre les pans de mur : densité homogène, le moins de murs vides possible.
    // cost[j] : meilleur coût pour placer les j premières œuvres sur les pans déjà parcourus.
    let cost: number[] = [0, ...items.map(() => Infinity)];
    const cuts: number[][] = [];
    for (const seg of segs) {
      const cap = Math.max(0.01, seg.to - seg.from);
      const next = items.map(() => Infinity).concat(Infinity);
      const cut = next.map(() => 0);
      for (let from = 0; from <= items.length; from++) {
        if (cost[from] === Infinity) continue;
        let used = 0;
        for (let to = from; to <= items.length; to++) {
          if (to > from) used += items[to - 1].w + gap;
          if (used > cap) break;
          const c = cost[from] + (used ? used ** 2 / cap : cap * 0.35);
          if (c < next[to]) { next[to] = c; cut[to] = from; }
        }
      }
      cost = next;
      cuts.push(cut);
    }
    let end = items.length;
    while (cost[end] === Infinity) end--;
    const rest = items.slice(end).flatMap((i) => (i.work ? [i.work] : []));
    const placements: Placement[] = [];
    let panel: { wall: WallId; x: number } | null = null;
    for (let k = segs.length - 1; k >= 0; k--) {
      const seg = segs[k];
      const row = items.slice(cuts[k][end], end);
      end = cuts[k][end];
      const free = (seg.to - seg.from - row.reduce((t, i) => t + i.w, 0)) / (row.length + 1);
      let x = seg.from;
      for (const it of row) {
        x += free + it.w / 2;
        if (it.work) placements.push({ workId: it.work.id, wall: seg.wall, x: round(x), y: round(Math.min(hangHeight(it.h), room.height - it.h / 2 - 0.1)), frame: it.frame });
        else panel = { wall: seg.wall, x: round(x) };
        x += it.w / 2;
      }
    }
    return { placements, panel: panel as { wall: WallId; x: number } | null, rest };
  };
  let best = attempt(["W", "N", "E"], 0.9);
  if (best.rest.length) best = attempt(WALLS, 0.6);
  return {
    room: { ...room, placements: best.placements, panelWall: best.panel?.wall ?? null, panelX: best.panel?.x ?? room.panelX },
    rest: best.rest,
  };
}

/** Première place libre sur un mur, ou null. */
export function freeSpot(room: Room, wall: WallId, works: Record<string, Work>, doors: Doors, w: number): number | null {
  const gap = 0.3;
  for (const seg of segments(room, doors, [wall])) {
    let x = seg.from;
    for (const it of itemsOnWall(room, wall, works)) {
      if (it.x + it.w / 2 < seg.from || it.x - it.w / 2 > seg.to) continue;
      if (it.x - it.w / 2 - gap - x >= w) return round(x + w / 2);
      x = Math.max(x, it.x + it.w / 2 + gap);
    }
    if (seg.to - x >= w) return round(x + w / 2);
  }
  return null;
}

export const round = (n: number) => Math.round(n * 100) / 100;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function newRoom(id: string, name: string): Room {
  return { id, name, text: "", environment: "verriere", width: 9, depth: 10, height: 4.6, wallColor: "#e9e8e3", wallColors: {}, floor: "parquet", lighting: "jour", frame: "noir", panelWall: "W", panelX: 1.5, placements: [] };
}

/** Compose des salles complètes à partir d'une liste d'œuvres (environ six par salle). */
export function compose(works: Work[], makeId: () => string, decor?: Partial<Decor>): Room[] {
  const count = Math.max(1, Math.ceil(works.length / 7));
  const rooms: Room[] = [];
  for (let i = 0; i < count; i++) {
    const chunk = works.slice(Math.round((i * works.length) / count), Math.round(((i + 1) * works.length) / count));
    const doors = doorsOf(i, count);
    const tallest = Math.max(0, ...chunk.map((w) => w.heightCm / 100));
    const empty = newRoom(makeId(), `Salle ${i + 1}`);
    const base = decor ? applyDecor(empty, decor) : { ...empty, wallColor: ["#e9e8e3", "#6d8078", "#4a6076"][i % 3] };
    base.height = clamp(round(Math.max(base.height, tallest + 1.4)), ...limits.height);
    const frames = Object.fromEntries(chunk.map((w) => [w.id, base.frame]));
    let result = autoHang(base, chunk, doors, frames);
    for (let d = base.depth + 2; result.rest.length && d <= limits.depth[1]; d += 2) {
      result = autoHang({ ...base, depth: d, width: Math.min(limits.width[1], base.width + (d - base.depth) / 2) }, chunk, doors, frames);
    }
    rooms.push(result.room);
  }
  return rooms;
}

export type Stop = { room: number; placement: Placement; work: Work };

/** Parcours de visite : salle par salle, dans le sens horaire. */
export function tour(expo: Exhibition): Stop[] {
  return expo.rooms.flatMap((room, i) =>
    WALLS.flatMap((wall) =>
      room.placements
        .filter((p) => p.wall === wall && expo.works[p.workId])
        .sort((a, b) => a.x - b.x)
        .map((placement) => ({ room: i, placement, work: expo.works[placement.workId] })),
    ),
  );
}
