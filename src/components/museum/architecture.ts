// Architecture des environnements. Repère local d'une salle : centre au sol, mur du fond vers -z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DOOR_HEIGHT, DOOR_WIDTH, doorSpan, footprint, wallLength, workSize, type Doors } from "@/lib/museum/layout";
import { wallSkin, type EnvironmentId } from "@/lib/museum/environments";
import { WALLS, type Room, type WallId, type Work } from "@/lib/museum/types";
import { GAP } from "./plan-geometry";
import type { Box, Glass, Lighting, LightScene, Spot, Vec } from "./lighting";
import { metric, statueBoxes, statueSpots } from "./sculpture/statue";
import { floors, lightTexture, surfaces, type Materials, type SurfaceName } from "./materials";

const linear = (hex: string): Vec => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const scaleVec = (v: Vec, k: number): Vec => [v[0] * k, v[1] * k, v[2] * k];

/** Repère d'un mur en coordonnées locales : origine en bas à gauche vu de l'intérieur. */
export function wallAxes(room: Pick<Room, "width" | "depth">, wall: WallId) {
  const [a, b] = [room.width / 2, room.depth / 2];
  switch (wall) {
    case "N": return { ox: -a, oz: -b, dx: 1, dz: 0, nx: 0, nz: 1, rot: 0 };
    case "E": return { ox: a, oz: -b, dx: 0, dz: 1, nx: -1, nz: 0, rot: -Math.PI / 2 };
    case "S": return { ox: a, oz: b, dx: -1, dz: 0, nx: 0, nz: -1, rot: Math.PI };
    case "W": return { ox: -a, oz: b, dx: 0, dz: -1, nx: 1, nz: 0, rot: Math.PI / 2 };
  }
}

/** Matière et teinte d'un mur. */
export function wallFinish(room: Room, wall: WallId): { surface: SurfaceName; tint: string } {
  const { material, paint } = wallSkin(room, wall);
  return { surface: material, tint: paint ?? "#ffffff" };
}

const RAIL = 1.35; // distance du rail de spots au mur
const railHeight = (room: Room) => Math.min(room.height - 0.12, 4.3);

type Beam = { axis: "x" | "z"; at: number; w: number; h: number; kind: "acier" | "bois" | "caisson" };
type Seat = "cuir" | "canape" | "beton" | "bois" | "pierre";
/** Traits d'architecture propres à chaque environnement. */
type Style = {
  /** Hauteur du puits de lumière. */
  well: number;
  /** Ciel visible au travers, ou verre laiteux. */
  sky: number;
  /** Verre laiteux : intensité vue. */
  glow?: number;
  rails: boolean; seat: Seat; plants: number;
  ceiling: { surface: SurfaceName; tint: number; albedo: Vec };
  trim: "musee" | "salon" | "palais" | "orangerie" | null;
  sun?: boolean;
  /** Menuiserie : pas en mètres et section, ou null. */
  bars: { step: number; t: number; cross: boolean; color: number } | null;
  rim: boolean;
};
const white: Style["ceiling"] = { surface: "platre", tint: 0xf7f6f2, albedo: [0.8, 0.8, 0.78] };
export const styles: Record<EnvironmentId, Style> = {
  galerie: { well: 0.12, sky: 0, rails: true, seat: "cuir", plants: 0, ceiling: white, trim: null, bars: { step: 1.5, t: 0.02, cross: false, color: 0xc9c9c4 }, rim: false },
  verriere: { well: 0.7, sky: 2.4, rails: false, seat: "cuir", plants: 1, ceiling: white, trim: "musee", bars: { step: 0.95, t: 0.045, cross: true, color: 0x3a3f42 }, rim: true },
  salon: { well: 0.45, sky: 0, rails: false, seat: "canape", plants: 0, ceiling: white, trim: "salon", bars: { step: 0.95, t: 0.045, cross: true, color: 0xc9c9c4 }, rim: true },
  atelier: { well: 0.6, sky: 1.5, rails: true, seat: "cuir", plants: 1, ceiling: { surface: "platre", tint: 0xc9c6bf, albedo: [0.55, 0.54, 0.52] }, trim: null, sun: true, bars: { step: 0.7, t: 0.045, cross: true, color: 0x3a3f42 }, rim: false },
  beton: { well: 0.9, sky: 0, rails: false, seat: "beton", plants: 0, ceiling: { surface: "beton-mur", tint: 0xffffff, albedo: [0.44, 0.43, 0.4] }, trim: null, bars: null, rim: false },
  palais: { well: 0.6, sky: 0, rails: false, seat: "pierre", plants: 0, ceiling: white, trim: "palais", bars: { step: 1.1, t: 0.04, cross: true, color: 0xd8d2c4 }, rim: true },
  chapelle: { well: 0.8, sky: 0, rails: false, seat: "bois", plants: 0, ceiling: { surface: "chaux", tint: 0xd9d2c3, albedo: [0.6, 0.56, 0.48] }, trim: null, bars: null, rim: false },
  bois: { well: 0.4, sky: 0, glow: 1.6, rails: false, seat: "bois", plants: 0, ceiling: { surface: "cedre", tint: 0xffffff, albedo: [0.43, 0.23, 0.1] }, trim: null, bars: { step: 0.6, t: 0.03, cross: true, color: 0x8a6a48 }, rim: false },
  orangerie: { well: 0.3, sky: 2.1, rails: false, seat: "pierre", plants: 4, ceiling: white, trim: "orangerie", bars: { step: 0.8, t: 0.04, cross: true, color: 0x40544a }, rim: false },
  noire: { well: 0.06, sky: 0, rails: true, seat: "cuir", plants: 0, ceiling: { surface: "platre", tint: 0x1b1c1e, albedo: [0.012, 0.012, 0.013] }, trim: null, bars: null, rim: false },
};
const hasRail = (room: Room) => styles[room.environment].rails || room.lighting === "soir";

type Plan = { glass: Glass[]; well: number; beams: Beam[]; benches: { x: number; z: number; w: number; d: number; h: number }[]; plants: { x: number; z: number }[]; spots: Spot[] };

/** Ouvertures, poutres, bancs et spots : tout ce qui façonne la lumière. */
export function planRoom(room: Room, works: Record<string, Work>): Plan {
  const { width: W, depth: D, environment: env } = room;
  const rect = (kx: number, kz: number): Glass => ({ x0: (-W * kx) / 2, x1: (W * kx) / 2, z0: (-D * kz) / 2, z1: (D * kz) / 2 });
  const style = styles[env];
  const beams: Beam[] = [];
  const across = (z: number, w: number, h: number, kind: Beam["kind"]) => beams.push({ axis: "x", at: z, w, h, kind });
  let glass: Glass[];
  switch (env) {
    case "galerie": {
      const n = Math.max(1, Math.round((D - 1.6) / 3));
      const pitch = (D - 1.6) / n;
      glass = Array.from({ length: n }, (_, i) => ({ x0: -W * 0.31, x1: W * 0.31, z0: -D / 2 + 0.8 + pitch * i + 0.45, z1: -D / 2 + 0.8 + pitch * (i + 1) - 0.45 }));
      break;
    }
    case "verriere": glass = [rect(0.6, 0.68)]; break;
    case "salon": glass = [rect(0.42, 0.5)]; break;
    case "atelier": {
      const n = Math.max(2, Math.round(D / 3));
      for (let i = 1; i < n; i++) across(-D / 2 + (D * i) / n, 0.18, 0.32, "acier");
      const p = D / n;
      glass = Array.from({ length: n }, (_, i) => ({ x0: -W * 0.27, x1: W * 0.27, z0: -D / 2 + p * i + 0.55, z1: -D / 2 + p * (i + 1) - 0.55 }));
      break;
    }
    case "beton": glass = [{ x0: -W / 2, x1: -W / 2 + 0.5, z0: -D / 2, z1: D / 2 }, { x0: W / 2 - 0.5, x1: W / 2, z0: -D / 2, z1: D / 2 }]; break;
    case "palais": {
      // Caissons : une trame de poutres blanches autour du jour central.
      glass = [rect(0.34, 0.46)];
      const [nx, nz] = [Math.max(3, Math.round(W / 1.9)), Math.max(3, Math.round(D / 1.9))];
      for (let i = 1; i < nz; i++) across(-D / 2 + (D * i) / nz, 0.2, 0.22, "caisson");
      for (let i = 1; i < nx; i++) beams.push({ axis: "z", at: -W / 2 + (W * i) / nx, w: 0.2, h: 0.22, kind: "caisson" });
      break;
    }
    case "chapelle": {
      const slit = Math.min(1.1, W * 0.13);
      glass = [{ x0: -slit / 2, x1: slit / 2, z0: -D / 2 + 0.5, z1: D / 2 - 0.5 }];
      const n = Math.max(2, Math.round(D / 2.3));
      for (let i = 0; i < n; i++) across(-D / 2 + (D * (i + 0.5)) / n, 0.24, 0.34, "bois");
      break;
    }
    case "bois": {
      glass = [rect(0.56, 0.7)];
      const n = Math.max(3, Math.min(22, Math.round(D / 1.1)));
      for (let i = 0; i < n; i++) across(-D / 2 + (D * (i + 0.5)) / n, 0.09, 0.26, "bois");
      break;
    }
    case "orangerie": {
      glass = [rect(0.84, 0.86)];
      const n = Math.max(2, Math.round(D / 3.4));
      for (let i = 1; i < n; i++) across(-D / 2 + (D * i) / n, 0.1, 0.2, "acier");
      break;
    }
    // Deux lignes lumineuses fines : sans elles, la salle serait noire de jour.
    case "noire": glass = [-1, 1].map((k) => ({ x0: k * W * 0.27 - 0.05, x1: k * W * 0.27 + 0.05, z0: -D * 0.38, z1: D * 0.38 })); break;
  }
  const statues = room.sculptures.filter((x) => works[x.workId]);
  const floor = statues.map((x) => footprint(works[x.workId], x));
  /** Place libre au sol, avec de quoi passer. */
  const clear = (x: number, z: number, w: number, d: number, pass: number) => floor.every((f) => x - w / 2 - pass > f.x1 || x + w / 2 + pass < f.x0 || z - d / 2 - pass > f.z1 || z + d / 2 + pass < f.z0);
  const benches: Plan["benches"] = [];
  if (W >= 7 && D >= 7) {
    const size = { canape: { w: 0.82, d: 1.81, h: 0.45 }, beton: { w: 0.55, d: 2.2, h: 0.44 }, pierre: { w: 0.55, d: 2, h: 0.45 }, bois: { w: 0.5, d: 2, h: 0.45 }, cuir: { w: 0.55, d: 1.8, h: 0.45 } }[style.seat];
    // Une rangée de bancs tous les dix mètres environ.
    const rows = Math.max(1, Math.round(D / 11));
    for (let i = 0; i < rows; i++) {
      const z = rows === 1 ? 0 : -D / 2 + (D * (i + 0.5)) / rows;
      for (const x of W >= 10 ? [-W * 0.2, W * 0.2] : [W * 0.18]) if (clear(x, z, size.w, size.d, 0.8)) benches.push({ x, z, ...size });
    }
  }
  // Des plantes dans les angles, seulement si aucune œuvre ni texte n'est à proximité.
  const corners = ([[1, 1], [-1, -1], [1, -1], [-1, 1]] as const).slice(0, style.plants).map(([kx, kz]) => ({ x: kx * (W / 2 - 0.65), z: kz * (D / 2 - 0.65) }));
  const hung = [...room.placements.filter((p) => works[p.workId]).map((p) => ({ wall: p.wall, x: p.x, half: works[p.workId].widthCm / 200 })), ...(room.panelWall ? [{ wall: room.panelWall, x: room.panelX, half: 0.75 }] : [])]
    .map((p) => { const a = wallAxes(room, p.wall); return { x: a.ox + a.dx * p.x, z: a.oz + a.dz * p.x, half: p.half }; });
  const plants = W < 6 ? [] : corners.filter((c) => hung.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > p.half + 1) && clear(c.x, c.z, 0.5, 0.5, 0.5));
  const night = room.lighting === "soir";
  const y = railHeight(room);
  const spots = room.placements.filter((p) => works[p.workId]).map((p): Spot => {
    const a = wallAxes(room, p.wall);
    const { w, h } = workSize(works[p.workId], p.frame);
    const target: Vec = [a.ox + a.dx * p.x, p.y, a.oz + a.dz * p.x];
    const pos: Vec = [target[0] + a.nx * RAIL, y, target[2] + a.nz * RAIL];
    const d = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]];
    const r = Math.hypot(...d);
    const half = Math.min(1.1, Math.atan(Math.hypot(w, h) / 2 / r) + 0.1);
    // Puissance selon la distance, pour que chaque œuvre reçoive la même lumière.
    const power = r * (night ? 1 : env === "noire" ? 0.42 : 0.14);
    return { pos, dir: [d[0] / r, d[1] / r, d[2] / r], power: scaleVec([1, 0.86, 0.68], power), inner: Math.cos(half), outer: Math.cos(Math.min(1.35, half + 0.32)) };
  });
  for (const x of statues) spots.push(...statueSpots(room, x, works[x.workId], y));
  return { glass, well: style.well, beams, benches, plants, spots };
}

/** Tronçons d'une poutre. Les caissons s'interrompent au droit du jour central. */
function beamRuns(room: Room, [g]: Glass[], b: Beam): [number, number][] {
  const half = (b.axis === "x" ? room.width : room.depth) / 2;
  const [lo, hi, a0, a1] = b.axis === "x" ? [g.z0, g.z1, g.x0, g.x1] : [g.x0, g.x1, g.z0, g.z1];
  return b.kind === "caisson" && b.at > lo - b.w / 2 && b.at < hi + b.w / 2 ? [[-half, a0 - 0.14], [a1 + 0.14, half]] : [[-half, half]];
}

export function lightScene(room: Room, works: Record<string, Work>, doors: Doors, plan = planRoom(room, works)): LightScene {
  const night = room.lighting === "soir";
  const wall = (id: WallId): Vec => {
    const { surface, tint } = wallFinish(room, id);
    return linear(tint).map((c, i) => c * surfaces[surface].albedo[i]) as Vec;
  };
  const ground = floors[room.floor];
  const floor = linear(ground.tint).map((c, i) => c * surfaces[ground.surface].albedo[i]) as Vec;
  const style = styles[room.environment];
  const { albedo: ceiling } = style.ceiling;
  // Un peu moins saturés que la réalité : l'œil compense la dominante d'une pièce, pas un écran.
  const soft = (c: Vec): Vec => { const g = (c[0] + c[1] + c[2]) / 3; return c.map((x) => g + (x - g) * 0.45) as Vec; };
  const boxes: Box[] = [
    ...plan.beams.flatMap((b) => beamRuns(room, plan.glass, b).map(([s0, s1]): Box => (b.axis === "x"
      ? { min: [s0, room.height - b.h, b.at - b.w / 2], max: [s1, room.height - 0.001, b.at + b.w / 2] }
      : { min: [b.at - b.w / 2, room.height - b.h, s0], max: [b.at + b.w / 2, room.height - 0.001, s1] }))),
    ...plan.benches.map((b): Box => ({ min: [b.x - b.w / 2, style.seat === "beton" || style.seat === "pierre" ? 0 : 0.2, b.z - b.d / 2], max: [b.x + b.w / 2, b.h, b.z + b.d / 2] })),
    ...plan.plants.map((p): Box => ({ min: [p.x - 0.17, 0, p.z - 0.17], max: [p.x + 0.17, 0.34, p.z + 0.17] })),
    ...room.sculptures.filter((x) => works[x.workId]).flatMap((x) => statueBoxes(x, works[x.workId])),
  ];
  const sun = style.sun && !night;
  return {
    W: room.width, D: room.depth, H: room.height,
    albedo: { floor: soft(floor), ceiling, N: soft(wall("N")), E: soft(wall("E")), S: soft(wall("S")), W: soft(wall("W")) },
    glass: plan.glass,
    sky: night ? [0.05, 0.058, 0.08] : sun ? [0.92, 1, 1.1] : [1, 1, 0.98],
    sun: sun ? { dir: [0.34, 0.9, 0.27], power: [3.5, 3.1, 2.5] } : undefined,
    spots: plan.spots, boxes,
    doors: { ...doors, half: DOOR_WIDTH / 2, height: DOOR_HEIGHT },
    step: sun ? 0.07 : night ? 0.05 : 0.1, night,
  };
}

/* ---------- Construction ---------- */

type Ctx = { room: Room; doors: Doors; plan: Plan; light: Lighting; mats: Materials; keep: <T extends { dispose: () => void }>(x: T) => T };

/** Quadrilatère horizontal, coordonnées de texture en mètres et carte de lumière sur toute la salle. */
function slab(room: Room, x0: number, x1: number, z0: number, z1: number, y: number, up: boolean) {
  const g = new THREE.BufferGeometry();
  const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  g.setAttribute("position", new THREE.Float32BufferAttribute(c.flatMap(([x, z]) => [x, y, z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(c.flatMap(() => [0, up ? 1 : -1, 0]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(c.flatMap(([x, z]) => [x, -z]), 2));
  g.setAttribute("uv1", new THREE.Float32BufferAttribute(c.flatMap(([x, z]) => [x / room.width + 0.5, z / room.depth + 0.5]), 2));
  g.setIndex(up ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3]);
  return g;
}

/** Profil extrudé le long d'un mur. Points du profil : [saillie, hauteur]. */
function moulding(profile: [number, number][], from: number, to: number, len: number, H: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const uv1: number[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [[z0, y0], [z1, y1]] = [profile[i], profile[i + 1]];
    const quad = [[from, y0, z0], [to, y0, z0], [to, y1, z1], [from, y0, z0], [to, y1, z1], [from, y1, z1]];
    for (const [x, y, z] of quad) { pos.push(x, y, z); uv.push(x, y + z); uv1.push(x / len, Math.min(0.995, y / H)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2));
  g.computeVertexNormals();
  return g;
}

/** Projette la carte de lumière du mur sur un élément posé en (cx, cy). */
export function onWall(g: THREE.BufferGeometry, cx: number, cy: number, len: number, H: number, flat = false) {
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = ((flat ? 0 : p.getX(i)) + cx) / len; uv[i * 2 + 1] = (p.getY(i) + cy) / H; }
  g.setAttribute("uv1", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Cadre mouluré rectangulaire (panneaux, chambranles, cadres d'œuvres). Points : [décalage vers l'extérieur, relief]. */
export function frameGeometry(w: number, h: number, profile: [number, number][], open = false) {
  const pos: number[] = [];
  const uv: number[] = [];
  const at = (corner: number, [o, z]: [number, number]) => {
    const sx = corner === 0 || corner === 3 ? -1 : 1;
    const sy = corner < 2 ? -1 : 1;
    // Chambranle ouvert : les montants descendent jusqu'au sol, sans traverse basse.
    return [sx * (w / 2 + o), open && sy < 0 ? -h / 2 : sy * (h / 2 + o), z];
  };
  for (let c = open ? 1 : 0; c < 4; c++) {
    const next = (c + 1) % 4;
    for (let i = 0; i < profile.length - 1; i++) {
      const [a, b, d, e] = [at(c, profile[i]), at(next, profile[i]), at(next, profile[i + 1]), at(c, profile[i + 1])];
      const along = (p: number[]) => (c % 2 ? p[1] : p[0]);
      const [t0, t1] = [i * 0.02, (i + 1) * 0.02];
      for (const [p, t] of [[a, t0], [d, t1], [b, t0], [a, t0], [e, t1], [d, t1]] as const) { pos.push(...p); uv.push(t, along(p)); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const box = (w: number, h: number, d: number, r = 0) => (r ? new RoundedBoxGeometry(w, h, d, 4, r) : new THREE.BoxGeometry(w, h, d));

export type Built = { group: THREE.Group; /** Cartes de lumière, par surface. */ maps: Record<string, THREE.Texture>; walls: THREE.Mesh[]; floor: THREE.Mesh; /** Matériaux éclairés par la capture de la salle. */ reflective: THREE.MeshStandardMaterial[] };

const CORNICE: [number, number][] = [[0, -0.34], [0.02, -0.34], [0.025, -0.3], [0.05, -0.285], [0.05, -0.24], [0.07, -0.21], [0.12, -0.17], [0.19, -0.14], [0.19, -0.1], [0.225, -0.09], [0.24, -0.05], [0.24, -0.02], [0.27, -0.02], [0.27, 0]];
const SMALL_CORNICE: [number, number][] = [[0, -0.16], [0.02, -0.16], [0.03, -0.12], [0.07, -0.06], [0.1, -0.04], [0.1, 0]];
const PANEL: [number, number][] = [[-0.045, 0.004], [-0.04, 0.014], [-0.028, 0.02], [-0.018, 0.012], [-0.008, 0.012], [0, 0.024], [0.008, 0.004]];
const CASING: [number, number][] = [[0, 0], [0, 0.03], [0.03, 0.036], [0.05, 0.03], [0.11, 0.034], [0.13, 0.055], [0.165, 0.055], [0.17, 0]];

export function buildRoom(ctx: Ctx): Built {
  const { room, doors, plan, light, mats, keep } = ctx;
  const { width: W, depth: D, height: H, environment: env } = room;
  const night = room.lighting === "soir";
  const group = new THREE.Group();
  const reflective: THREE.MeshStandardMaterial[] = [];
  const maps = Object.fromEntries(Object.entries(light.maps).map(([k, m]) => [k, keep(lightTexture(m))]));
  const std = (name: SurfaceName, tint?: THREE.ColorRepresentation) => { const m = keep(mats.standard(name, tint)); reflective.push(m); return m; };
  const metal = (color: number, rough = 0.45) => { const m = keep(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.25 })); reflective.push(m); return m; };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group) => { const mesh = new THREE.Mesh(keep(g), m); parent.add(mesh); return mesh; };

  const style = styles[env];

  // Sol (jusque sous le passage)
  const ground = std(floors[room.floor].surface, floors[room.floor].tint);
  if (floors[room.floor].rough) ground.roughness = floors[room.floor].rough!;
  const floor = add(slab(room, -W / 2, W / 2, -D / 2 - (doors.north ? GAP : 0), D / 2, 0, true), mats.lit(ground, maps.floor, { mirror: true }));

  // Murs et leurs moulures, dans le repère du mur
  const walls: THREE.Mesh[] = [];
  for (const wall of WALLS) {
    const { surface, tint } = wallFinish(room, wall);
    const len = wallLength(room, wall);
    const door = doorSpan(room, wall, doors);
    const a = wallAxes(room, wall);
    const normal = new THREE.Vector3(a.nx, 0, a.nz);
    const side = new THREE.Group();
    side.position.set(a.ox, 0, a.oz);
    side.rotation.y = a.rot;
    group.add(side);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    if (door) { shape.lineTo(door[0], 0); shape.lineTo(door[0], DOOR_HEIGHT); shape.lineTo(door[1], DOOR_HEIGHT); shape.lineTo(door[1], 0); }
    shape.lineTo(len, 0); shape.lineTo(len, H); shape.lineTo(0, H);
    const g = new THREE.ShapeGeometry(shape);
    const uv1 = g.attributes.uv.clone();
    for (let i = 0; i < uv1.count; i++) uv1.setXY(i, uv1.getX(i) / len, uv1.getY(i) / H);
    g.setAttribute("uv1", uv1);
    walls.push(add(g, mats.lit(std(surface, tint), maps[wall]), side));

    const trim = (color: THREE.ColorRepresentation) => mats.lit(std("platre", color), maps[wall], { wall: normal });
    const runs: [number, number][] = door ? [[0, door[0]], [door[1], len]] : [[0, len]];
    const white = 0xf3f0e8;
    if (style.trim === "palais") {
      // Grande corniche, plinthe haute et pilastres aux angles et de part et d'autre des passages.
      const m = trim(0xefeae0);
      add(moulding(CORNICE.map(([z, y]) => [z * 1.25, H - 0.22 + y * 1.25]), 0, len, len, H), m, side);
      add(moulding([[0, H - 0.22], [0.02, H - 0.22], [0.02, H]], 0, len, len, H), m, side);
      const spotsAt = [0.24, len - 0.24, ...(door ? [door[0] - 0.24, door[1] + 0.24] : [])];
      const pilaster = (cx: number, y0: number, y1: number, w: number, d: number) => { const g = metric(box(w, y1 - y0, d)); add(onWall(g, cx, (y0 + y1) / 2, len, H), m, side).position.set(cx, (y0 + y1) / 2, d / 2); };
      for (const x of spotsAt) { pilaster(x, 0.24, H - 0.72, 0.34, 0.06); pilaster(x, 0, 0.24, 0.42, 0.09); pilaster(x, H - 0.78, H - 0.64, 0.42, 0.1); }
      const base: [number, number][] = [[0.035, 0], [0.035, 0.19], [0.028, 0.21], [0.012, 0.225], [0, 0.24]];
      for (const [x0, x1] of runs) add(moulding(base, x0 ? x0 + 0.45 : 0.45, x1 < len ? x1 - 0.45 : len - 0.45, len, H), m, side);
      if (door) {
        const g = metric(box(DOOR_WIDTH + 0.9, 0.24, 0.13));
        add(onWall(g, (door[0] + door[1]) / 2, DOOR_HEIGHT + 0.12, len, H), m, side).position.set((door[0] + door[1]) / 2, DOOR_HEIGHT + 0.12, 0.065);
      }
    } else if (style.trim) {
      const m = trim(white);
      add(moulding((style.trim === "salon" ? CORNICE : SMALL_CORNICE).map(([z, y]) => [z, H + y]), 0, len, len, H), m, side);
      const base: [number, number][] = env === "salon" ? [[0.03, 0], [0.03, 0.17], [0.024, 0.19], [0.014, 0.2], [0, 0.215]] : [[0.018, 0], [0.018, 0.15], [0, 0.165]];
      const pad = env === "salon" ? 0.17 : 0.12;
      for (const [x0, x1] of runs) add(moulding(base, x0 ? x0 + pad : 0, x1 < len ? x1 - pad : len, len, H), m, side);
      if (door) {
        const k = env === "salon" ? 1 : 0.7;
        const c = add(onWall(frameGeometry(DOOR_WIDTH, DOOR_HEIGHT, CASING.map(([o, z]) => [o * k, z * k]), true), (door[0] + door[1]) / 2, DOOR_HEIGHT / 2, len, H), m, side);
        c.position.set((door[0] + door[1]) / 2, DOOR_HEIGHT / 2, 0);
      }
      if (env === "salon") {
        // Lambris bas : cimaise et panneaux moulurés, sous la zone d'accrochage.
        const rail: [number, number][] = [[0, 0.8], [0.012, 0.8], [0.02, 0.825], [0.036, 0.835], [0.036, 0.855], [0.02, 0.865], [0, 0.87]];
        const same = trim(tint);
        for (const [x0, x1] of runs) {
          const [s, e] = [x0 ? x0 + 0.17 : 0, x1 < len ? x1 - 0.17 : len];
          add(moulding(rail, s, e, len, H), same, side);
          const n = Math.max(1, Math.round((e - s) / 1.5));
          const pw = (e - s) / n - 0.22;
          if (pw < 0.3) continue;
          for (let i = 0; i < n; i++) {
            const pg = frameGeometry(pw, 0.4, PANEL);
            const cx = s + ((e - s) * (i + 0.5)) / n;
            add(onWall(pg, cx, 0.5, len, H), same, side).position.set(cx, 0.5, 0);
          }
        }
      }
    } else if (env === "galerie" || env === "noire") {
      const gap = keep(new THREE.MeshBasicMaterial({ color: 0x15161a }));
      for (const [x0, x1] of runs) add(moulding([[0.002, 0], [0.002, 0.03]], x0, x1, len, H), gap, side);
    } else if (env === "atelier" && door) {
      const m = metal(0x2a2b2d, 0.55);
      const c = add(frameGeometry(DOOR_WIDTH, DOOR_HEIGHT, [[0, 0], [0, 0.09], [0.012, 0.09], [0.012, 0.02], [0.13, 0.02], [0.13, 0]], true), m, side);
      c.position.set((door[0] + door[1]) / 2, DOOR_HEIGHT / 2, 0);
    }
  }

  // Passage dans l'épaisseur du mur
  if (doors.north) {
    // Éclairé par la lumière du mur voisin, un peu atténuée dans l'épaisseur.
    const { surface, tint } = wallFinish(room, "N");
    const inner = (k: number) => {
      const m = env === "atelier" ? metal(0x2a2b2d, 0.55) : std(style.trim ? "platre" : surface, style.trim ? 0xf3f0e8 : tint);
      mats.lit(m, maps.N).lightMapIntensity = k;
      return m;
    };
    const [jamb, head] = [inner(0.8), inner(0.5)];
    const z = -D / 2 - GAP / 2;
    for (const k of [-1, 1]) {
      const p = add(onWall(metric(box(0.02, DOOR_HEIGHT, GAP)), W / 2 + k * (DOOR_WIDTH / 2 + 0.3), DOOR_HEIGHT / 2, W, H, true), jamb);
      p.position.set(k * (DOOR_WIDTH / 2 + 0.01), DOOR_HEIGHT / 2, z);
    }
    add(onWall(metric(box(DOOR_WIDTH + 0.04, 0.02, GAP)), W / 2, DOOR_HEIGHT + 0.15, W, H), head).position.set(0, DOOR_HEIGHT + 0.01, z);
  }

  // Plafond percé
  const outline = new THREE.Shape([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const edge = 0.0005;
  for (const g of plan.glass) outline.holes.push(new THREE.Path([[g.x0 + edge, g.z0 + edge], [g.x0 + edge, g.z1 - edge], [g.x1 - edge, g.z1 - edge], [g.x1 - edge, g.z0 + edge]].map(([x, y]) => new THREE.Vector2(x, y))));
  const cg = new THREE.ShapeGeometry(outline);
  const cp = cg.attributes.position;
  const lm = new Float32Array(cp.count * 2);
  for (let i = 0; i < cp.count; i++) { lm[i * 2] = cp.getX(i) / W + 0.5; lm[i * 2 + 1] = cp.getY(i) / D + 0.5; }
  cg.setAttribute("uv1", new THREE.BufferAttribute(lm, 2));
  cg.rotateX(Math.PI / 2);
  add(cg, mats.lit(std(style.ceiling.surface, style.ceiling.tint), maps.ceiling)).position.y = H;

  buildGlass(ctx, group, add, night);

  if (plan.beams.length) {
    const steel = plan.beams.some((b) => b.kind === "acier") ? metal(env === "orangerie" ? 0x4a5f54 : 0x7a7f82, 0.6) : null;
    const timber = env === "chapelle" ? std("noyer", 0xb0a8a0) : env === "bois" ? std("cedre", 0xf4ece2) : null;
    const plaster = plan.beams.some((b) => b.kind === "caisson") ? std("platre", 0xf3efe6) : null;
    for (const b of plan.beams) {
      const long = b.axis === "x" ? W : D;
      if (b.kind === "acier") for (const [h, d, y] of [[0.03, b.w, 0.015], [0.03, b.w, b.h - 0.015], [b.h - 0.04, 0.016, b.h / 2]]) add(box(W, h, d), steel!).position.set(0, H - y, b.at);
      else if (b.kind === "bois") add(metric(box(long, b.h, b.w, 0.008), true), timber!).position.set(0, H - b.h / 2, b.at);
      else {
        for (const [s0, s1] of beamRuns(room, plan.glass, b)) {
          const l = s1 - s0;
          if (l < 0.05) continue;
          const mesh = add(metric(b.axis === "x" ? box(l, b.h, b.w) : box(b.w, b.h, l)), plaster!);
          mesh.position.set(b.axis === "x" ? (s0 + s1) / 2 : b.at, H - b.h / 2, b.axis === "x" ? b.at : (s0 + s1) / 2);
        }
      }
    }
  }
  if (hasRail(room)) buildRails(ctx, group, add, metal(0x18191b, 0.5));

  // Bancs (le canapé du salon est un modèle chargé à part)
  if (style.seat !== "canape" && plan.benches.length) {
    const wood = std("chene", env === "bois" ? 0xe0bd94 : 0xffffff);
    const leather = style.seat === "cuir" ? std("cuir", env === "galerie" ? 0x9a9a9a : env === "noire" ? 0x6a6a6a : 0xffffff) : null;
    const block = style.seat === "beton" ? std("beton-mur") : style.seat === "pierre" ? std(env === "palais" ? "marbre" : "pierre") : null;
    for (const b of plan.benches) {
      const bench = new THREE.Group();
      bench.position.set(b.x, 0, b.z);
      group.add(bench);
      if (style.seat === "beton") {
        add(metric(box(b.w - 0.1, 0.36, b.d - 0.3, 0.008)), block!, bench).position.y = 0.18;
        add(metric(box(b.w, 0.06, b.d, 0.012)), wood, bench).position.y = 0.41;
      } else if (style.seat === "pierre") {
        for (const k of [-1, 1]) add(metric(box(b.w - 0.12, b.h - 0.09, 0.28, 0.01)), block!, bench).position.set(0, (b.h - 0.09) / 2, k * (b.d / 2 - 0.35));
        add(metric(box(b.w, 0.09, b.d, 0.014)), block!, bench).position.y = b.h - 0.045;
      } else if (style.seat === "bois") {
        add(metric(box(b.w, 0.07, b.d, 0.01)), wood, bench).position.y = b.h - 0.035;
        for (const k of [-1, 1]) add(metric(box(b.w - 0.06, b.h - 0.07, 0.07, 0.008)), wood, bench).position.set(0, (b.h - 0.07) / 2, k * (b.d / 2 - 0.22));
      } else {
        add(metric(box(b.w, 0.1, b.d, 0.035)), leather!, bench).position.y = b.h - 0.05;
        add(metric(box(b.w - 0.03, 0.05, b.d - 0.03, 0.006)), wood, bench).position.y = b.h - 0.125;
        const legs = env === "atelier" || env === "noire" ? metal(0x222326, 0.5) : wood;
        for (const x of [-1, 1]) for (const z of [-1, 1]) add(metric(box(0.045, b.h - 0.15, 0.045, 0.005), true), legs, bench).position.set(x * (b.w / 2 - 0.06), (b.h - 0.15) / 2, z * (b.d / 2 - 0.12));
      }
    }
  }
  return { group, maps, walls, floor, reflective };
}

type Add = (g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D) => THREE.Mesh;

/** Verrières : puits de lumière, vitrage et menuiserie. */
function buildGlass({ room, plan, mats, keep }: Ctx, group: THREE.Group, add: Add, night: boolean) {
  const { height: H, environment: env } = room;
  const style = styles[env];
  const sky = style.sky ? mats.sky() : null;
  const pane = keep(new THREE.MeshBasicMaterial(night
    ? { color: new THREE.Color(0.018, 0.028, 0.06) }
    : sky ? { map: sky, color: new THREE.Color().setScalar(style.sky) } : { color: new THREE.Color(1.9, 1.9, 1.86).multiplyScalar((style.glow ?? 1.9) / 1.9) }));
  const curb = keep(new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(0.03, 0.035, 0.05) : env === "beton" ? new THREE.Color(0.62, 0.61, 0.58) : env === "bois" ? new THREE.Color(0.62, 0.42, 0.25) : env === "noire" ? new THREE.Color(0.02, 0.02, 0.02) : new THREE.Color(0.8, 0.8, 0.79), side: THREE.DoubleSide }));
  const bar = keep(new THREE.MeshBasicMaterial({ color: night ? 0x0c0d10 : style.bars?.color ?? 0xc9c9c4 }));
  const top = H + plan.well;
  for (const g of plan.glass) {
    const [w, d] = [g.x1 - g.x0, g.z1 - g.z0];
    const [cx, cz] = [(g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2];
    const p = add(new THREE.PlaneGeometry(w, d), pane);
    p.userData.pane = true;
    p.rotation.x = Math.PI / 2;
    p.position.set(cx, top, cz);
    for (const k of [-1, 1]) {
      const a = add(new THREE.PlaneGeometry(d, plan.well), curb);
      a.rotation.y = Math.PI / 2;
      a.position.set(cx + (k * w) / 2, H + plan.well / 2, cz);
      add(new THREE.PlaneGeometry(w, plan.well), curb).position.set(cx, H + plan.well / 2, cz + (k * d) / 2);
    }
    if (style.rim) {
      const rim = add(frameGeometry(w, d, [[-0.02, 0], [-0.02, 0.03], [0.03, 0.06], [0.08, 0.05], [0.12, 0.02], [0.14, 0]]), keep(new THREE.MeshBasicMaterial({ color: night ? 0x3a3a3d : 0xe4e2db })));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx, H, cz);
    }
    if (!style.bars) continue;
    const { t, cross } = style.bars;
    // Une très grande verrière garde un nombre raisonnable de barreaux.
    const step = Math.max(style.bars.step, w / 28, d / 38);
    const [nx, nz] = [Math.max(1, Math.round(w / step)), Math.max(1, Math.round(d / (step * 1.35)))];
    for (let i = 0; i <= nx; i++) add(box(t, 0.09, d), bar).position.set(g.x0 + (w * i) / nx, top - 0.05, cz);
    if (cross) for (let i = 0; i <= nz; i++) add(box(w, 0.09, t), bar).position.set(cx, top - 0.05, g.z0 + (d * i) / nz);
  }
}

/** Rails et projecteurs orientés vers les œuvres. */
function buildRails({ room, plan, keep }: Ctx, group: THREE.Group, add: Add, black: THREE.Material) {
  const y = railHeight(room);
  const [x, z] = [Math.max(0.3, room.width / 2 - RAIL), Math.max(0.3, room.depth / 2 - RAIL)];
  // Un projecteur loin du rail de ceinture (sculptures au milieu de la salle) est porté par une traverse.
  const crossbars = new Map<number, number>();
  for (const { pos } of plan.spots) {
    if (Math.abs(Math.abs(pos[0]) - x) < 0.05 || Math.abs(Math.abs(pos[2]) - z) < 0.05) continue;
    const at = Math.round(pos[2] * 20) / 20;
    crossbars.set(at, Math.max(crossbars.get(at) ?? x, Math.abs(pos[0]) + 0.1));
  }
  for (const [at, half] of crossbars) add(box(half * 2, 0.035, 0.035), black).position.set(0, y + 0.06, at);
  for (const k of [-1, 1]) {
    add(box(0.035, 0.035, z * 2), black).position.set(k * x, y + 0.06, 0);
    add(box(x * 2, 0.035, 0.035), black).position.set(0, y + 0.06, k * z);
    if (room.height - y > 0.2) for (const j of [-1, 0, 1]) {
      const rod = room.height - y - 0.06;
      add(new THREE.CylinderGeometry(0.005, 0.005, rod, 6), black).position.set(k * x, y + 0.06 + rod / 2, j * z * 0.96);
    }
  }
  const body = keep(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 20));
  const lens = keep(new THREE.CircleGeometry(0.029, 20));
  const glow = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.7, 2.2) }));
  for (const s of plan.spots) {
    const head = new THREE.Group();
    head.position.set(...s.pos);
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...s.dir));
    const tube = new THREE.Mesh(body, black);
    tube.rotation.x = Math.PI / 2;
    const disc = new THREE.Mesh(lens, glow);
    disc.position.z = 0.076;
    head.add(tube, disc);
    group.add(head);
  }
}
