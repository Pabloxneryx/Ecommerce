// Géométrie des salles : fonctions pures partagées par le site, l'éditeur et le moteur 3D.
import { applyDecor, type Decor } from "./environments";
import { WALLS, limits, type BaseId, type Exhibition, type FrameId, type Placement, type Room, type RoomSize, type Statue, type WallId, type Work } from "./types";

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
  // Un cabinet se remplit plus serré qu'une grande salle.
  if (best.rest.length) best = attempt(WALLS, 0.35);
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
  return { id, name, text: "", environment: "verriere", width: 9, depth: 10, height: 4.6, wallColor: "#e9e8e3", wallColors: {}, wallMaterial: null, wallMaterials: {}, floor: "parquet", lighting: "jour", frame: "noir", panelWall: "W", panelX: 1.5, placements: [], sculptures: [] };
}

/* ---------- Sculptures ---------- */

/** Débord du socle autour de la sculpture, et hauteur imposée. */
const baseShape: Record<BaseId, { margin: number; height?: number }> = {
  blanc: { margin: 0.07 }, noir: { margin: 0.07 }, pierre: { margin: 0.08 }, bois: { margin: 0.07 }, colonne: { margin: 0.05 }, estrade: { margin: 0.35 }, aucun: { margin: 0, height: 0 },
};
/** Emprise du socle au sol, dans le repère de la sculpture (en mètres). */
export function baseSize(work: Work, base: BaseId) {
  const { margin } = baseShape[base];
  const [w, d] = [work.widthCm / 100 + 2 * margin, work.depthCm / 100 + 2 * margin];
  return base === "colonne" ? { w: Math.hypot(w, d) * 0.86, d: Math.hypot(w, d) * 0.86 } : { w, d };
}
export const baseHeight = (s: Pick<Statue, "base" | "baseHeight">) => baseShape[s.base].height ?? s.baseHeight;

/** Présentation conseillée : une petite pièce monte à hauteur du regard, une grande reste près du sol. */
export function defaultBase(work: Work, room?: Room): Pick<Statue, "base" | "baseHeight"> {
  const h = work.heightCm / 100;
  if (h > 1.7) return { base: "estrade", baseHeight: 0.12 };
  const top = room ? room.height - h - 0.4 : 9;
  const dark = room && ["noire", "atelier"].includes(room.environment);
  return { base: dark ? "noir" : "blanc", baseHeight: round(clamp(Math.min(1.5 - h / 2, top), 0.12, 1.2)) };
}

/** Rectangle occupé au sol, rotation comprise. */
export function footprint(work: Work, s: Pick<Statue, "x" | "z" | "turn" | "base">) {
  const { w, d } = baseSize(work, s.base);
  const [sin, cos] = [Math.abs(Math.sin((s.turn * Math.PI) / 180)), Math.abs(Math.cos((s.turn * Math.PI) / 180))];
  const [hw, hd] = [(w * cos + d * sin) / 2, (w * sin + d * cos) / 2];
  return { x0: s.x - hw, x1: s.x + hw, z0: s.z - hd, z1: s.z + hd };
}

/** Marge minimale jusqu'aux murs, aux passages et aux autres sculptures : négative si la place est mauvaise. */
function clearance(room: Room, work: Work, s: Pick<Statue, "x" | "z" | "turn" | "base">, others: ReturnType<typeof footprint>[], doors: Doors) {
  const f = footprint(work, s);
  const gap = (o: ReturnType<typeof footprint>) => Math.max(o.x0 - f.x1, f.x0 - o.x1, o.z0 - f.z1, f.z0 - o.z1);
  const list = [room.width / 2 + f.x0, room.width / 2 - f.x1, room.depth / 2 + f.z0, room.depth / 2 - f.z1, ...others.map(gap)];
  const half = DOOR_WIDTH / 2;
  // Un passage reste dégagé sur 1,20 m.
  if (doors.north) list.push(gap({ x0: -half, x1: half, z0: -room.depth / 2 - 1, z1: -room.depth / 2 + 1.2 }));
  if (doors.south) list.push(gap({ x0: -half, x1: half, z0: room.depth / 2 - 1.2, z1: room.depth / 2 + 1 }));
  return Math.min(...list);
}

/** Sculptures qui se touchent, dépassent de la salle (murs ou plafond) ou bloquent un passage. */
export function floorConflicts(room: Room, works: Record<string, Work>, doors: Doors): Set<string> {
  const list = room.sculptures.filter((s) => works[s.workId]);
  return new Set(list.filter((s) => {
    const work = works[s.workId];
    const others = list.filter((o) => o !== s).map((o) => footprint(works[o.workId], o));
    return clearance(room, work, s, others, doors) < -0.001 || baseHeight(s) + work.heightCm / 100 > room.height;
  }).map((s) => s.workId));
}

/** Meilleure place libre au sol : le centre d'abord, puis le plus loin possible des murs et des autres sculptures. Null si rien ne convient. */
export function freeFloor(room: Room, work: Work, works: Record<string, Work>, doors: Doors, need = 0.55): Statue | null {
  const look = defaultBase(work, room);
  if (look.baseHeight + work.heightCm / 100 > room.height - 0.1) return null;
  const others = room.sculptures.filter((s) => works[s.workId] && s.workId !== work.id).map((s) => footprint(works[s.workId], s));
  let best: Statue | null = null;
  let score = -Infinity;
  const step = Math.max(0.25, Math.min(room.width, room.depth) / 24);
  const [nx, nz] = [Math.floor(room.width / 2 / step), Math.floor(room.depth / 2 / step)];
  for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) {
    const s = { workId: work.id, x: round(i * step), z: round(j * step), turn: 0, ...look };
    // À distance égale, on préfère l'axe de la salle.
    const open = clearance(room, work, s, others, doors);
    if (open <= need) continue;
    // Depuis l'entrée, deux sculptures dans la même file se cachent.
    const me = footprint(work, s);
    const hidden = others.some((o) => me.x0 < o.x1 + 0.2 && me.x1 > o.x0 - 0.2) ? 0.9 : 0;
    const v = open - hidden - Math.abs(s.x) * 0.02 - Math.abs(s.z) * 0.01;
    if (v > score + 0.001) { score = v; best = s; }
  }
  return best;
}

/** Disposition en quinconce : la plus grande pièce au fond dans l'axe, les autres de part et d'autre. */
function staggered(room: Room, i: number, n: number) {
  if (n === 1) return { x: 0, z: 0 };
  if (n === 2) return { x: (i ? 1 : -1) * room.width * 0.2, z: (i ? 1 : -1) * room.depth * 0.06 };
  if (i === 0) return { x: 0, z: -room.depth * 0.2 };
  const rows = Math.ceil((n - 1) / 2);
  const row = Math.floor((i - 1) / 2);
  return { x: (i % 2 ? -1 : 1) * room.width * 0.25, z: rows === 1 ? room.depth * 0.1 : -room.depth * 0.08 + (room.depth * 0.36 * row) / (rows - 1) };
}

/** Pose les sculptures une à une. `rest` : celles qui n'ont pas trouvé de place. */
export function placeStatues(room: Room, list: Work[], doors: Doors): { room: Room; rest: Work[] } {
  const works = Object.fromEntries(list.map((w) => [w.id, w]));
  let next: Room = { ...room, sculptures: [] };
  const rest: Work[] = [];
  const sorted = [...list].sort((a, b) => b.widthCm * b.depthCm - a.widthCm * a.depthCm);
  for (const [i, w] of sorted.entries()) {
    const at = staggered(room, i, sorted.length);
    const look = defaultBase(w, room);
    const wish: Statue = { workId: w.id, x: round(at.x), z: round(at.z), turn: 0, ...look };
    const taken = next.sculptures.map((x) => footprint(works[x.workId], x));
    const fits = look.baseHeight + w.heightCm / 100 <= room.height - 0.1 && clearance(next, w, wish, taken, doors) > 0.55;
    const s = fits ? wish : freeFloor(next, w, works, doors);
    if (s) next = { ...next, sculptures: [...next.sculptures, s] }; else rest.push(w);
  }
  return { room: next, rest };
}

/* ---------- Dimensions ---------- */

/** Change les dimensions d'une salle. Chaque œuvre garde sa position relative sur son mur ou au sol. */
export function resizeRoom(room: Room, size: Partial<RoomSize>, works: Record<string, Work>): Room {
  const next = { ...room, ...size };
  const [kx, kz] = [next.width / room.width, next.depth / room.depth];
  const along = (wall: WallId) => (wall === "N" || wall === "S" ? kx : kz);
  const fit = (x: number, w: number, wall: WallId) => { const len = wallLength(next, wall); return round(clamp(x * along(wall), w / 2, Math.max(w / 2, len - w / 2))); };
  next.placements = room.placements.map((p) => {
    const size = works[p.workId] && workSize(works[p.workId], p.frame);
    if (!size) return p;
    return { ...p, x: fit(p.x, size.w, p.wall), y: round(clamp(p.y, size.h / 2 + 0.05, Math.max(size.h / 2 + 0.05, next.height - size.h / 2 - 0.05))) };
  });
  if (room.panelWall) next.panelX = fit(room.panelX, PANEL.width, room.panelWall);
  next.sculptures = room.sculptures.map((s) => ({ ...s, x: round(s.x * kx), z: round(s.z * kz) }));
  return next;
}

export const isSculpture = (w: Work) => w.kind === "sculpture";

/** Accroche et pose une liste d'œuvres dans une salle. */
function fill(room: Room, works: Work[], doors: Doors) {
  const frames = Object.fromEntries(works.map((w) => [w.id, room.frame]));
  const walls = autoHang(room, works.filter((w) => !isSculpture(w)), doors, frames);
  const floor = placeStatues(walls.room, works.filter(isSculpture), doors);
  return { room: floor.room, rest: [...walls.rest, ...floor.rest] };
}

/**
 * Compose des salles complètes à partir d'une liste d'œuvres. Sans format imposé : environ sept tableaux et trois sculptures par salle,
 * agrandie au besoin. Avec un format : autant de salles de cette taille qu'il en faut.
 */
export function compose(works: Work[], makeId: () => string, decor?: Partial<Decor>, size?: RoomSize): Room[] {
  const hung = works.filter((w) => !isSculpture(w)).length;
  const least = Math.max(1, Math.ceil(hung / 7), Math.ceil((works.length - hung) / 3));
  const build = (count: number) => Array.from({ length: count }, (_, i) => {
    const chunk = [false, true].flatMap((k) => { const l = works.filter((w) => isSculpture(w) === k); return l.slice(Math.round((i * l.length) / count), Math.round(((i + 1) * l.length) / count)); });
    const doors = doorsOf(i, count);
    const tallest = Math.max(0, ...chunk.map((w) => w.heightCm / 100));
    const empty = newRoom(makeId(), `Salle ${i + 1}`);
    let base = decor ? applyDecor(empty, decor) : { ...empty, wallColor: ["#e9e8e3", "#6d8078", "#4a6076"][i % 3] };
    if (size) base = { ...base, width: size.width, depth: size.depth, height: size.height };
    base.height = clamp(round(Math.max(base.height, tallest + (size ? 0.7 : 1.4))), ...limits.height);
    let result = fill(base, chunk, doors);
    const fits = result.rest.length === 0;
    for (let d = base.depth + 2; result.rest.length && (!size || count >= works.length) && d <= limits.depth[1]; d += 2) {
      result = fill({ ...base, depth: d, width: Math.min(limits.width[1], base.width + (d - base.depth) / 2) }, chunk, doors);
    }
    return { room: result.room, fits };
  });
  if (!size) return build(least).map((r) => r.room);
  for (let count = 1; ; count++) {
    const rooms = build(count);
    if (count >= works.length || rooms.every((r) => r.fits)) return rooms.map((r) => r.room);
  }
}

/** Étape de la visite : une œuvre accrochée (placement) ou une sculpture (statue). */
export type Stop = { room: number; work: Work } & ({ placement: Placement; statue?: undefined } | { placement?: undefined; statue: Statue });

/** Parcours de visite : salle par salle, les murs dans le sens horaire puis les sculptures. */
export function tour(expo: Pick<Exhibition, "rooms" | "works">): Stop[] {
  return expo.rooms.flatMap((room, i): Stop[] => [
    ...WALLS.flatMap((wall) =>
      room.placements
        .filter((p) => p.wall === wall && expo.works[p.workId])
        .sort((a, b) => a.x - b.x)
        .map((placement) => ({ room: i, placement, work: expo.works[placement.workId] })),
    ),
    ...room.sculptures.filter((s) => expo.works[s.workId]).sort((a, b) => b.z - a.z || a.x - b.x).map((statue) => ({ room: i, statue, work: expo.works[statue.workId] })),
  ]);
}
