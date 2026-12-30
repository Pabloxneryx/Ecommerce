// Une sculpture dans une salle : le modèle, son socle, son cartel et son ombre au sol. Repère local : centre au sol, face vers +z.
import * as THREE from "three";
import { baseHeight, baseSize } from "@/lib/museum/layout";
import { finishTones, type Room, type Statue, type Work } from "@/lib/museum/types";
import type { Box, Spot, Vec } from "../lighting";
import type { Materials, SurfaceName } from "../materials";
import { labelTexture, shadowTexture } from "../textures";
import type { SculptureMesh } from "./format";
import { keyed, sculptureGeometry, sculptureMaterial, type Keys } from "./finish";

/** Coordonnées de texture en mètres, face par face. */
export function metric(g: THREE.BufferGeometry, swap = false) {
  const [p, n, uv] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
  for (let i = 0; i < p.count; i++) {
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, swap ? v : u, swap ? u : v);
  }
  return g;
}

const turned = (s: Statue, x: number, z: number): [number, number] => {
  const a = (s.turn * Math.PI) / 180;
  return [s.x + x * Math.cos(a) + z * Math.sin(a), s.z - x * Math.sin(a) + z * Math.cos(a)];
};

/** Deux projecteurs par sculpture, de part et d'autre de sa face, à la hauteur du rail. */
export function statueSpots(room: Room, s: Statue, work: Work, y: number): Spot[] {
  const night = room.lighting === "soir";
  const h = work.heightCm / 100;
  const mid = baseHeight(s) + h * 0.55;
  const size = Math.hypot(h, work.widthCm / 100, work.depthCm / 100);
  const back = 1.3 + size * 0.35;
  return [[-0.75, 0.85, 1], [0.95, 0.35, 0.45]].map(([kx, kz, k]): Spot => {
    const [px, pz] = turned(s, kx * back, kz * back);
    const inside = (v: number, half: number) => Math.min(half - 0.3, Math.max(-half + 0.3, v));
    const pos: Vec = [inside(px, room.width / 2), y, inside(pz, room.depth / 2)];
    const d = [s.x - pos[0], mid - pos[1], s.z - pos[2]];
    const r = Math.hypot(...d);
    const half = Math.min(1, Math.atan((size * 0.55) / r) + 0.08);
    const power = r * (night ? 0.85 : room.environment === "noire" ? 0.55 : 0.2) * k;
    return { pos, dir: [d[0] / r, d[1] / r, d[2] / r], power: [power, power * 0.86, power * 0.68], inner: Math.cos(half), outer: Math.cos(half + 0.3) };
  });
}

/** Volumes qui arrêtent la lumière : le socle et le cœur de la sculpture. */
export function statueBoxes(s: Statue, work: Work): Box[] {
  const h = work.heightCm / 100;
  const base = baseHeight(s);
  const a = (s.turn * Math.PI) / 180;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const tilted = s.turn % 90 !== 0;
  /** Emprise au sol, tournée : découpée en tranches pour que l'ombre ne déborde pas du volume. */
  const slices = (w: number, d: number, round: boolean, y0: number, y1: number, n: number): Box[] => {
    const reach = round ? w / 2 : (Math.abs(w * sin) + Math.abs(d * cos)) / 2;
    if (!round && !tilted) n = 1;
    return Array.from({ length: n }, (_, i): Box | null => {
      const z = reach * ((2 * i + 1) / n - 1);
      let [lo, hi] = [-9, 9];
      if (round) { hi = Math.sqrt(Math.max(0, reach * reach - z * z)); lo = -hi; } else for (const [k, m, half] of [[cos, -z * sin, w / 2], [sin, z * cos, d / 2]]) {
        if (Math.abs(k) < 1e-6) continue;
        const [p, q] = [(-half - m) / k, (half - m) / k];
        lo = Math.max(lo, Math.min(p, q));
        hi = Math.min(hi, Math.max(p, q));
      }
      return hi <= lo ? null : { min: [s.x + lo, y0, s.z + z - reach / n], max: [s.x + hi, y1, s.z + z + reach / n] };
    }).filter((b): b is Box => b !== null);
  };
  const { w, d } = baseSize(work, s.base);
  return [
    ...slices((work.widthCm / 100) * 0.6, (work.depthCm / 100) * 0.6, false, base + 0.02, base + h * 0.92, 3),
    ...(base > 0.01 ? slices(w * (s.base === "colonne" ? 0.84 : 0.96), d * 0.96, s.base === "colonne", 0, base, 5) : []),
  ];
}

/** Surfaces photographiées nécessaires aux socles. */
export const baseSurface = (s: Statue): SurfaceName | null => ({ blanc: "platre", noir: null, pierre: "pierre", bois: "chene", colonne: "marbre", estrade: "platre", aucun: null } as const)[s.base];

type Tools = { mats: Materials; font: string; keep: <T extends { dispose: () => void }>(x: T) => T; reflective: THREE.MeshStandardMaterial[] };

export async function buildStatue(room: Room, s: Statue, work: Work, mesh: SculptureMesh | null, { mats, font, keep, reflective }: Tools) {
  const night = room.lighting === "soir";
  const h = work.heightCm / 100;
  const top = baseHeight(s);
  const g = new THREE.Group();
  g.position.set(s.x, 0, s.z);
  g.rotation.y = (s.turn * Math.PI) / 180;
  const dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
  const keys: Keys = night
    ? [{ dir: dir(-0.75, 1.15, 0.85), color: new THREE.Color(3.4, 2.95, 2.4) }, { dir: dir(0.95, 1, 0.35), color: new THREE.Color(1.3, 1.12, 0.92) }]
    : room.environment === "noire"
      ? [{ dir: dir(-0.75, 1.15, 0.85), color: new THREE.Color(2.6, 2.35, 2) }, { dir: dir(0.95, 1, 0.35), color: new THREE.Color(1, 0.9, 0.76) }]
      : [{ dir: dir(-0.75, 1.15, 0.85), color: new THREE.Color(1.15, 1.1, 1) }, { dir: dir(0.95, 1, 0.35), color: new THREE.Color(0.4, 0.38, 0.35) }];
  const own = (m: THREE.MeshStandardMaterial, ao = false) => { keep(m); reflective.push(m); return keyed(m, keys, ao); };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(keep(geo), m); g.add(o); return o; };

  const { w, d } = baseSize(work, s.base);
  if (top > 0.01) {
    const plain = (color: string, roughness: number) => own(new THREE.MeshStandardMaterial({ color, roughness }));
    if (s.base === "colonne") {
      const r = w / 2;
      const profile: [number, number][] = [[0, 0], [1, 0], [1, 0.05], [0.96, 0.075], [0.86, 0.09], [0.82, 0.12], [0.8, top - 0.12], [0.84, top - 0.1], [0.9, top - 0.075], [1, top - 0.05], [1, top], [0, top]];
      const geo = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x * r, Math.min(top, Math.max(0, y)))), 56);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * r, geo.attributes.position.getY(i));
      add(geo, own(mats.standard("marbre", 0xf4f0e8)));
    } else {
      // Joint creux au pied : le socle semble posé, pas collé.
      const foot = s.base === "estrade" ? 0.02 : 0.03;
      add(new THREE.BoxGeometry(w - 0.03, foot, d - 0.03), plain("#1a1a1b", 0.9)).position.y = foot / 2;
      const m = { blanc: () => own(mats.standard("platre", 0xf3f1ec)), estrade: () => own(mats.standard("platre", 0xe9e7e1)), noir: () => plain("#1d1e20", 0.42), pierre: () => own(mats.standard("pierre")), bois: () => own(mats.standard("chene")) }[s.base as "blanc"]();
      const body = Math.max(0.01, top - foot);
      add(metric(new THREE.BoxGeometry(w, body, d), s.base === "bois"), m).position.y = foot + body / 2;
    }
  }
  if (mesh) {
    const body = add(sculptureGeometry(mesh, work.finish, h), own(await sculptureMaterial(mesh, work.finish), true));
    body.position.y = top;
  } else {
    // Modèle introuvable : un volume neutre garde la place, le cartel reste lisible.
    add(new THREE.BoxGeometry(work.widthCm / 100, h, work.depthCm / 100), own(new THREE.MeshStandardMaterial({ color: finishTones[work.finish], roughness: 0.9 }))).position.y = top + h / 2;
  }

  const margin = 0.25;
  const [sw, sd] = top > 0.01 ? [w, d] : [(work.widthCm / 100) * 0.7, (work.depthCm / 100) * 0.7];
  const shadow = add(new THREE.PlaneGeometry(sw + 2 * margin, sd + 2 * margin), keep(new THREE.MeshBasicMaterial({ map: keep(shadowTexture(sw, sd, margin, night)), transparent: true, depthWrite: false })));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.003;
  shadow.renderOrder = 2;
  shadow.userData.photo = "skip"; // le rendu photo calcule la vraie

  // Cartel : sur la face du socle s'il est assez haut, sinon sur un petit pupitre devant, à droite.
  const label = add(new THREE.PlaneGeometry(0.2, 0.1125), keep(new THREE.MeshBasicMaterial({ map: keep(labelTexture(work, font)), color: night ? 0xd8d4cc : 0xf2f1ee, toneMapped: false })));
  label.userData.photo = "label";
  if (top >= 0.5 && w >= 0.26 && s.base !== "colonne") label.position.set(0, top - 0.16, d / 2 + 0.003);
  else {
    const metal = own(new THREE.MeshStandardMaterial({ color: 0x26272a, roughness: 0.5, metalness: 0.3 }));
    const [x, z] = [w / 2 + 0.12, d / 2 + 0.02];
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.86, 12), metal).position.set(x, 0.43, z);
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 32), metal).position.set(x, 0.006, z);
    const plate = add(new THREE.BoxGeometry(0.22, 0.1325, 0.008), metal);
    for (const [o, off] of [[plate, 0], [label, 0.006]] as const) { o.rotation.x = -0.85; o.position.set(x, 0.88 + off * Math.sin(0.85), z + off * Math.cos(0.85)); }
  }

  // Volume simple pour le clic : tester chaque triangle à chaque mouvement de souris serait lent.
  const target = add(new THREE.BoxGeometry(Math.max(w, 0.25), top + h, Math.max(d, 0.25)), keep(new THREE.MeshBasicMaterial()));
  target.position.y = (top + h) / 2;
  target.visible = false;
  target.userData.photo = "skip";
  return { group: g, targets: [target, label] as THREE.Mesh[] };
}
