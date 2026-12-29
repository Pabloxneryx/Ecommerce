// Architecture des environnements. Repère local d'une salle : centre au sol, mur du fond vers -z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DOOR_HEIGHT, DOOR_WIDTH, doorSpan, wallLength, workSize, type Doors } from "@/lib/museum/layout";
import { environments } from "@/lib/museum/environments";
import { WALLS, type Room, type WallId, type Work } from "@/lib/museum/types";
import { GAP } from "./plan-geometry";
import type { Box, Glass, Lighting, LightScene, Spot, Vec } from "./lighting";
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

/** Matière et teinte d'un mur. Un mur brut auquel on donne une couleur est enduit et peint. */
export function wallFinish(room: Room, wall: WallId): { surface: SurfaceName; tint: string } {
  const own = room.wallColors[wall];
  if (own) return { surface: "platre", tint: own };
  const surface = environments[room.environment].wall;
  return { surface, tint: surface === "platre" ? room.wallColor : "#ffffff" };
}

const RAIL = 1.35; // distance du rail de spots au mur
const railHeight = (room: Room) => Math.min(room.height - 0.12, 4.3);
const hasRail = (room: Room) => room.environment === "galerie" || room.environment === "atelier" || room.lighting === "soir";

type Plan = { glass: Glass[]; well: number; beams: number[]; benches: { x: number; z: number; w: number; d: number; h: number }[]; plant: { x: number; z: number } | null; spots: Spot[] };

/** Ouvertures, poutres, bancs et spots : tout ce qui façonne la lumière. */
export function planRoom(room: Room, works: Record<string, Work>): Plan {
  const { width: W, depth: D, environment: env } = room;
  const rect = (kx: number, kz: number): Glass => ({ x0: (-W * kx) / 2, x1: (W * kx) / 2, z0: (-D * kz) / 2, z1: (D * kz) / 2 });
  const beams: number[] = [];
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
      for (let i = 1; i < n; i++) beams.push(-D / 2 + (D * i) / n);
      const p = D / n;
      glass = Array.from({ length: n }, (_, i) => ({ x0: -W * 0.27, x1: W * 0.27, z0: -D / 2 + p * i + 0.55, z1: -D / 2 + p * (i + 1) - 0.55 }));
      break;
    }
    case "beton": glass = [{ x0: -W / 2, x1: -W / 2 + 0.5, z0: -D / 2, z1: D / 2 }, { x0: W / 2 - 0.5, x1: W / 2, z0: -D / 2, z1: D / 2 }]; break;
  }
  const benches: Plan["benches"] = [];
  if (W >= 7 && D >= 7) {
    const sofa = env === "salon";
    const size = sofa ? { w: 0.82, d: 1.81, h: 0.45 } : env === "beton" ? { w: 0.55, d: 2.2, h: 0.44 } : { w: 0.55, d: 1.8, h: 0.45 };
    for (const x of W >= 10 ? [-W * 0.2, W * 0.2] : [W * 0.18]) benches.push({ x, z: 0, ...size });
  }
  // Une plante dans l'angle de l'entrée, seulement si aucune œuvre ni texte n'est à proximité.
  const busy = (wall: WallId, from: number, to: number) => room.placements.some((p) => p.wall === wall && p.x > from && p.x < to) || (room.panelWall === wall && room.panelX > from - 0.5 && room.panelX < to + 0.5);
  const plant = (env === "verriere" || env === "atelier") && !busy("E", D - 1.8, D) && !busy("S", 0, 1.8) ? { x: W / 2 - 0.65, z: D / 2 - 0.65 } : null;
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
    const power = r * (night ? 1 : 0.14);
    return { pos, dir: [d[0] / r, d[1] / r, d[2] / r], power: scaleVec([1, 0.86, 0.68], power), inner: Math.cos(half), outer: Math.cos(Math.min(1.35, half + 0.32)) };
  });
  return { glass, well: { galerie: 0.12, verriere: 0.7, salon: 0.45, atelier: 0.6, beton: 0.9 }[env], beams, benches, plant, spots };
}

export function lightScene(room: Room, works: Record<string, Work>, doors: Doors, plan = planRoom(room, works)): LightScene {
  const night = room.lighting === "soir";
  const wall = (id: WallId): Vec => {
    const { surface, tint } = wallFinish(room, id);
    return surface === "platre" ? linear(tint).map((c) => c * 0.84) as Vec : surfaces[surface].albedo;
  };
  const ground = floors[room.floor];
  const floor = linear(ground.tint).map((c, i) => c * surfaces[ground.surface].albedo[i]) as Vec;
  const ceiling: Vec = room.environment === "beton" ? surfaces["beton-mur"].albedo : room.environment === "atelier" ? [0.55, 0.54, 0.52] : [0.8, 0.8, 0.78];
  // Un peu moins saturés que la réalité : l'œil compense la dominante d'une pièce, pas un écran.
  const soft = (c: Vec): Vec => { const g = (c[0] + c[1] + c[2]) / 3; return c.map((x) => g + (x - g) * 0.45) as Vec; };
  const boxes: Box[] = [
    ...plan.beams.map((z): Box => ({ min: [-room.width / 2, room.height - 0.32, z - 0.09], max: [room.width / 2, room.height - 0.001, z + 0.09] })),
    ...plan.benches.map((b): Box => ({ min: [b.x - b.w / 2, room.environment === "beton" ? 0 : 0.2, b.z - b.d / 2], max: [b.x + b.w / 2, b.h, b.z + b.d / 2] })),
  ];
  if (plan.plant) boxes.push({ min: [plan.plant.x - 0.17, 0, plan.plant.z - 0.17], max: [plan.plant.x + 0.17, 0.34, plan.plant.z + 0.17] });
  const sun = room.environment === "atelier" && !night;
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

/** Coordonnées de texture d'une boîte, en mètres. */
function metric(g: THREE.BufferGeometry, swap = false) {
  const [p, n, uv] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
  for (let i = 0; i < p.count; i++) {
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getY(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, swap ? v : u, swap ? u : v);
  }
  return g;
}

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

  // Sol (jusque sous le passage)
  const floor = add(slab(room, -W / 2, W / 2, -D / 2 - (doors.north ? GAP : 0), D / 2, 0, true), mats.lit(std(floors[room.floor].surface, floors[room.floor].tint), maps.floor, { mirror: true }));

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
    if (env === "verriere" || env === "salon") {
      const m = trim(white);
      add(moulding((env === "salon" ? CORNICE : SMALL_CORNICE).map(([z, y]) => [z, H + y]), 0, len, len, H), m, side);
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
    } else if (env === "galerie") {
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
      const m = env === "atelier" ? metal(0x2a2b2d, 0.55) : std(surface, env === "salon" || env === "verriere" ? 0xf3f0e8 : tint);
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
  const ceilName: SurfaceName = env === "beton" ? "beton-mur" : "platre";
  add(cg, mats.lit(std(ceilName, env === "atelier" ? 0xc9c6bf : env === "beton" ? 0xffffff : 0xf7f6f2), maps.ceiling)).position.y = H;

  buildGlass(ctx, group, add, night);

  // Poutres d'acier en I
  if (plan.beams.length) {
    const steel = metal(0x7a7f82, 0.6);
    for (const z of plan.beams) {
      for (const [h, d, y] of [[0.03, 0.18, 0.015], [0.03, 0.18, 0.305], [0.28, 0.016, 0.16]]) add(box(W, h, d), steel).position.set(0, H - y, z);
    }
  }
  if (hasRail(room)) buildRails(ctx, group, add, metal(0x18191b, 0.5));

  // Bancs (le canapé du salon est un modèle chargé à part)
  if (env !== "salon") {
    const wood = std("chene");
    for (const b of plan.benches) {
      const bench = new THREE.Group();
      bench.position.set(b.x, 0, b.z);
      group.add(bench);
      if (env === "beton") {
        add(metric(box(b.w - 0.1, 0.36, b.d - 0.3, 0.008)), std("beton-mur"), bench).position.y = 0.18;
        add(metric(box(b.w, 0.06, b.d, 0.012), false), wood, bench).position.y = 0.41;
      } else {
        const leather = std("cuir", env === "galerie" ? 0x9a9a9a : 0xffffff);
        add(metric(box(b.w, 0.1, b.d, 0.035)), leather, bench).position.y = b.h - 0.05;
        add(metric(box(b.w - 0.03, 0.05, b.d - 0.03, 0.006)), wood, bench).position.y = b.h - 0.125;
        const legs = env === "atelier" ? metal(0x222326, 0.5) : wood;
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
  const sky = env === "atelier" || env === "verriere" ? mats.sky() : null;
  const pane = keep(new THREE.MeshBasicMaterial(night
    ? { color: new THREE.Color(0.018, 0.028, 0.06) }
    : sky ? { map: sky, color: new THREE.Color().setScalar(env === "atelier" ? 1.5 : 2.4) } : { color: new THREE.Color(1.9, 1.9, 1.86) }));
  const curb = keep(new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(0.03, 0.035, 0.05) : env === "beton" ? new THREE.Color(0.62, 0.61, 0.58) : new THREE.Color(0.8, 0.8, 0.79), side: THREE.DoubleSide }));
  const dark = env === "atelier" || env === "verriere";
  const bar = keep(new THREE.MeshBasicMaterial({ color: night ? 0x0c0d10 : dark ? 0x3a3f42 : 0xc9c9c4 }));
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
    if (env === "beton") continue;
    if (env === "salon" || env === "verriere") {
      const rim = add(frameGeometry(w, d, [[-0.02, 0], [-0.02, 0.03], [0.03, 0.06], [0.08, 0.05], [0.12, 0.02], [0.14, 0]]), keep(new THREE.MeshBasicMaterial({ color: night ? 0x3a3a3d : 0xe4e2db })));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx, H, cz);
    }
    const step = env === "atelier" ? 0.7 : env === "galerie" ? 1.5 : 0.95;
    const t = env === "galerie" ? 0.02 : 0.045;
    const [nx, nz] = [Math.max(1, Math.round(w / step)), Math.max(1, Math.round(d / (step * 1.35)))];
    for (let i = 0; i <= nx; i++) add(box(t, 0.09, d), bar).position.set(g.x0 + (w * i) / nx, top - 0.05, cz);
    if (env !== "galerie") for (let i = 0; i <= nz; i++) add(box(w, 0.09, t), bar).position.set(cx, top - 0.05, g.z0 + (d * i) / nz);
  }
}

/** Rails et projecteurs orientés vers les œuvres. */
function buildRails({ room, plan, keep }: Ctx, group: THREE.Group, add: Add, black: THREE.Material) {
  const y = railHeight(room);
  const [x, z] = [room.width / 2 - RAIL, room.depth / 2 - RAIL];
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
