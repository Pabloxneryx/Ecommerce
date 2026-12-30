// Lumière d'une salle, calculée une fois : ciel, soleil et spots, ombres douces et rebonds colorés entre les surfaces.
// Coordonnées locales : x de -W/2 à W/2, y depuis le sol, z de -D/2 (mur du fond) à D/2 (mur d'entrée).

export type Vec = [number, number, number];
export type Box = { min: Vec; max: Vec };
export type Glass = { x0: number; x1: number; z0: number; z1: number };
export type Spot = { pos: Vec; dir: Vec; power: Vec; inner: number; outer: number };
export type SurfaceId = "floor" | "ceiling" | "N" | "E" | "S" | "W";
export type LightScene = {
  W: number; D: number; H: number;
  albedo: Record<SurfaceId, Vec>;
  glass: Glass[];
  sky: Vec;
  sun?: { dir: Vec; power: Vec };
  spots: Spot[];
  boxes: Box[];
  doors: { north: boolean; south: boolean; half: number; height: number };
  /** Finesse de la carte de lumière, en mètres. */
  step: number;
  /** Référence d'exposition : moyenne des cimaises (jour) ou zones éclairées (soir). */
  night: boolean;
};
export type LightMap = { w: number; h: number; data: Float32Array };
export type Lighting = { maps: Record<SurfaceId, LightMap>; /** Exposition et balance des blancs appliquées aux cartes. */ white: number[]; tinge: number };

/** Applique à une source l'exposition retenue pour la salle. */
export function grade({ white, tinge }: Lighting, c: Vec): Vec {
  const v = c.map((x, k) => x * white[k]);
  const g = (v[0] + v[1] + v[2]) / 3;
  return [g + (v[0] - g) * tinge, g + (v[1] - g) * tinge, g + (v[2] - g) * tinge];
}

type Surface = { id: SurfaceId; o: Vec; u: Vec; v: Vec; n: Vec; lu: number; lv: number };

/** u : de gauche à droite vu de l'intérieur ; v : du sol au plafond (sol et plafond : x puis z). */
function surfaces({ W, D, H }: LightScene): Surface[] {
  const [a, b] = [W / 2, D / 2];
  return [
    { id: "floor", o: [-a, 0, -b], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], lu: W, lv: D },
    { id: "ceiling", o: [-a, H, -b], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], lu: W, lv: D },
    { id: "N", o: [-a, 0, -b], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], lu: W, lv: H },
    { id: "E", o: [a, 0, -b], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], lu: D, lv: H },
    { id: "S", o: [a, 0, b], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], lu: W, lv: H },
    { id: "W", o: [-a, 0, b], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], lu: D, lv: H },
  ];
}

const point = (s: Surface, a: number, b: number): Vec => [s.o[0] + s.u[0] * a + s.v[0] * b, s.o[1] + s.u[1] * a + s.v[1] * b, s.o[2] + s.u[2] * a + s.v[2] * b];

/** Distance du premier obstacle sur le segment p + t·d, t dans ]0, max[. */
function blocked(boxes: Box[], px: number, py: number, pz: number, dx: number, dy: number, dz: number, max: number) {
  for (const { min, max: hi } of boxes) {
    let t0 = 0.001;
    let t1 = max;
    const slab = (p: number, d: number, lo: number, up: number) => {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > up) t1 = -1; return; }
      const [a, b] = [(lo - p) / d, (up - p) / d];
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    };
    slab(px, dx, min[0], hi[0]);
    if (t1 > t0) slab(py, dy, min[1], hi[1]);
    if (t1 > t0) slab(pz, dz, min[2], hi[2]);
    if (t1 > t0) return true;
  }
  return false;
}

/** Éclairement exact d'une ouverture rectangulaire horizontale (formule de Lambert). */
function rectIrradiance(g: Glass, H: number, p: Vec, n: Vec) {
  const c = [[g.x0, g.z0], [g.x1, g.z0], [g.x1, g.z1], [g.x0, g.z1]].map(([x, z]) => {
    const v = [x - p[0], Math.max(0.02, H - p[1]), z - p[2]];
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  });
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [c[i], c[(i + 1) % 4]];
    const x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(x[0], x[1], x[2]);
    if (l < 1e-7) continue;
    sum += (Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * (x[0] * n[0] + x[1] * n[1] + x[2] * n[2])) / l;
  }
  return Math.abs(sum) / 2;
}

function direct(sc: LightScene, s: Surface, p: Vec, out: Float32Array, at: number) {
  const { n } = s;
  if (s.id !== "ceiling") {
    for (const g of sc.glass) {
      let e = rectIrradiance(g, sc.H, p, n);
      if (sc.boxes.length && e > 0) {
        let seen = 0;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          const [x, z] = [g.x0 + ((g.x1 - g.x0) * (i + 0.5)) / 4, g.z0 + ((g.z1 - g.z0) * (j + 0.5)) / 4];
          if (!blocked(sc.boxes, p[0], p[1], p[2], x - p[0], sc.H - p[1], z - p[2], 0.999)) seen++;
        }
        e *= seen / 16;
      }
      for (let k = 0; k < 3; k++) out[at + k] += sc.sky[k] * e;
    }
    if (sc.sun) {
      const cos = n[0] * sc.sun.dir[0] + n[1] * sc.sun.dir[1] + n[2] * sc.sun.dir[2];
      if (cos > 0) {
        let lit = 0;
        for (let i = 0; i < 9; i++) {
          const d: Vec = [sc.sun.dir[0] + ((i % 3) - 1) * 0.008, sc.sun.dir[1], sc.sun.dir[2] + (Math.floor(i / 3) - 1) * 0.008];
          const t = (sc.H - p[1]) / d[1];
          const [x, z] = [p[0] + d[0] * t, p[2] + d[2] * t];
          if (sc.glass.some((g) => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1) && !blocked(sc.boxes, p[0], p[1], p[2], d[0], d[1], d[2], t)) lit++;
        }
        for (let k = 0; k < 3; k++) out[at + k] += (sc.sun.power[k] * cos * lit) / 9;
      }
    }
  }
  for (const l of sc.spots) {
    const d: Vec = [l.pos[0] - p[0], l.pos[1] - p[1], l.pos[2] - p[2]];
    const r = Math.hypot(d[0], d[1], d[2]);
    const cos = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / r;
    if (cos <= 0) continue;
    const axis = -(d[0] * l.dir[0] + d[1] * l.dir[1] + d[2] * l.dir[2]) / r;
    const f = Math.min(1, Math.max(0, (axis - l.outer) / (l.inner - l.outer)));
    if (f <= 0) continue;
    const e = (f * f * (3 - 2 * f) * cos) / Math.max(0.5, r); // optique « lèche-mur » : décroissance adoucie
    if (sc.boxes.length && blocked(sc.boxes, p[0], p[1], p[2], d[0], d[1], d[2], 0.97)) continue;
    for (let k = 0; k < 3; k++) out[at + k] += l.power[k] * e;
  }
}

const RAYS = 128;

export function solveLighting(sc: LightScene): Lighting {
  const list = surfaces(sc);

  // 1. Grille grossière pour les rebonds.
  // Une salle monumentale garde un temps de calcul raisonnable.
  const cell = Math.max(0.5, Math.sqrt((2 * (sc.W * sc.D + sc.W * sc.H + sc.D * sc.H)) / 9000));
  let count = 0;
  const coarse = list.map((s) => {
    const [w, h] = [Math.ceil(s.lu / cell), Math.ceil(s.lv / cell)];
    const first = count;
    count += w * h;
    return { s, w, h, first };
  });
  const E = new Float32Array(count * 3);
  const rho = new Float32Array(count * 3);
  const hits = new Int32Array(count * RAYS); // -1 : mobilier ; -2 : ouverture
  const [a, b] = [sc.W / 2, sc.D / 2];
  const lookup = (px: number, py: number, pz: number, dx: number, dy: number, dz: number) => {
    const tx = dx > 0 ? (a - px) / dx : dx < 0 ? (-a - px) / dx : Infinity;
    const ty = dy > 0 ? (sc.H - py) / dy : dy < 0 ? -py / dy : Infinity;
    const tz = dz > 0 ? (b - pz) / dz : dz < 0 ? (-b - pz) / dz : Infinity;
    const t = Math.min(tx, ty, tz);
    if (sc.boxes.length && blocked(sc.boxes, px, py, pz, dx, dy, dz, t)) return -1;
    const [x, y, z] = [px + dx * t, py + dy * t, pz + dz * t];
    const i = t === ty ? (dy > 0 ? 1 : 0) : t === tz ? (dz > 0 ? 4 : 2) : dx > 0 ? 3 : 5;
    const { s, w, h, first } = coarse[i];
    if (i === 1 && sc.glass.some((g) => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1)) return -2;
    const u = (x - s.o[0]) * s.u[0] + (z - s.o[2]) * s.u[2];
    const v = s.v[1] ? y : z - s.o[2];
    return first + Math.min(h - 1, Math.max(0, Math.floor((v / s.lv) * h))) * w + Math.min(w - 1, Math.max(0, Math.floor((u / s.lu) * w)));
  };
  // Directions réparties selon le cosinus (spirale de Fibonacci), identiques partout : pas de bruit.
  const dirs = Array.from({ length: RAYS }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / RAYS);
    const phi = i * 2.399963;
    return [r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(1 - r * r)];
  });
  for (const { s, w, h, first } of coarse) {
    const [u, v, n] = [s.u, s.v, s.n];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const id = first + j * w + i;
      const p = point(s, ((i + 0.5) / w) * s.lu, ((j + 0.5) / h) * s.lv);
      direct(sc, s, p, E, id * 3);
      const door = (s.id === "N" && sc.doors.north) || (s.id === "S" && sc.doors.south) ? Math.abs(p[0]) < sc.doors.half && p[1] < sc.doors.height : false;
      const glazed = s.id === "ceiling" && sc.glass.some((g) => p[0] > g.x0 && p[0] < g.x1 && p[2] > g.z0 && p[2] < g.z1);
      for (let k = 0; k < 3; k++) rho[id * 3 + k] = glazed ? 0 : sc.albedo[s.id][k] * (door ? 0.7 : 1);
      for (let r = 0; r < RAYS; r++) {
        const d = dirs[r];
        hits[id * RAYS + r] = lookup(p[0] + n[0] * 0.002, p[1] + n[1] * 0.002, p[2] + n[2] * 0.002, u[0] * d[0] + v[0] * d[1] + n[0] * d[2], u[1] * d[0] + v[1] * d[1] + n[1] * d[2], u[2] * d[0] + v[2] * d[1] + n[2] * d[2]);
      }
    }
  }

  // 2. Quatre rebonds.
  const indirect = new Float32Array(count * 3);
  let bounce = E;
  for (let pass = 0; pass < 4; pass++) {
    const B = new Float32Array(count * 3);
    const mean = [0, 0, 0];
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) { B[i * 3 + k] = (bounce[i * 3 + k] * rho[i * 3 + k]) / Math.PI; mean[k] += B[i * 3 + k] / count; }
    const next = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      for (let r = 0; r < RAYS; r++) {
        const h = hits[i * RAYS + r];
        for (let k = 0; k < 3; k++) next[i * 3 + k] += h >= 0 ? B[h * 3 + k] : h === -1 ? mean[k] * 0.35 : 0;
      }
      for (let k = 0; k < 3; k++) { next[i * 3 + k] *= Math.PI / RAYS; indirect[i * 3 + k] += next[i * 3 + k]; }
    }
    bounce = next;
  }

  // 3. Grille fine : lumière directe précise + rebonds interpolés.
  const maps = {} as Record<SurfaceId, LightMap>;
  const belt: number[] = [];
  for (const { s, w: cw, h: ch, first } of coarse) {
    const [w, h] = [Math.min(256, Math.ceil(s.lu / sc.step)), Math.min(256, Math.ceil(s.lv / sc.step))];
    const data = new Float32Array(w * h * 3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const at = (j * w + i) * 3;
      const p = point(s, ((i + 0.5) / w) * s.lu, ((j + 0.5) / h) * s.lv);
      direct(sc, s, p, data, at);
      const [x, y] = [Math.min(cw - 1, Math.max(0, ((i + 0.5) / w) * cw - 0.5)), Math.min(ch - 1, Math.max(0, ((j + 0.5) / h) * ch - 0.5))];
      const [x0, y0] = [Math.floor(x), Math.floor(y)];
      const [x1, y1] = [Math.min(cw - 1, x0 + 1), Math.min(ch - 1, y0 + 1)];
      const [fx, fy] = [x - x0, y - y0];
      for (let k = 0; k < 3; k++) {
        const g = (cx: number, cy: number) => indirect[(first + cy * cw + cx) * 3 + k];
        data[at + k] += (g(x0, y0) * (1 - fx) + g(x1, y0) * fx) * (1 - fy) + (g(x0, y1) * (1 - fx) + g(x1, y1) * fx) * fy;
      }
      if (s.v[1] && p[1] > 1 && p[1] < 2.2) belt.push(data[at] * 0.3 + data[at + 1] * 0.5 + data[at + 2] * 0.2);
    }
    maps[s.id] = { w, h, data };
  }

  // 4. Exposition : les cimaises reçoivent la même lumière dans tous les environnements, les œuvres restent donc justes.
  belt.sort((x, y) => x - y);
  const ref = sc.night ? belt[Math.floor(belt.length * 0.93)] : belt.reduce((x, y) => x + y, 0) / belt.length;
  const scale = (Math.PI * (sc.night ? 0.95 : 1.1)) / Math.max(1e-6, ref);
  // Balance des blancs, comme sur un appareil photo : retire l'essentiel de la dominante renvoyée par le sol et les murs.
  const tone = [0, 0, 0];
  for (const id of ["N", "E", "S", "W"] as const) maps[id].data.forEach((x, i) => { tone[i % 3] += x; });
  const grey = (tone[0] + tone[1] + tone[2]) / 3;
  const keep = sc.night ? 0.45 : 0.75;
  const white = tone.map((c) => scale * (grey / c) ** keep);
  for (const m of Object.values(maps)) for (let i = 0; i < m.data.length; i++) m.data[i] *= white[i % 3];
  // Les reflets colorés de la pièce restent perceptibles, sans déformer la couleur de peinture choisie.
  const tinge = sc.night ? 0.5 : 0.35;
  for (const { data } of Object.values(maps)) {
    for (let i = 0; i < data.length; i += 3) {
      const g = (data[i] + data[i + 1] + data[i + 2]) / 3;
      for (let k = 0; k < 3; k++) data[i + k] = g + (data[i + k] - g) * tinge;
    }
  }
  // L'œil lit un plafond blanc comme blanc, même quand seul le parquet l'éclaire.
  const c = maps.ceiling.data;
  for (let i = 0; i < c.length; i += 3) {
    const g = (c[i] + c[i + 1] + c[i + 2]) / 3;
    for (let k = 0; k < 3; k++) c[i + k] = (g + (c[i + k] - g) * 0.4) * (sc.night ? 1 : 1.25);
  }
  for (let i = 0; i < maps.floor.data.length; i++) maps.floor.data[i] *= 0.82;
  return { maps, white, tinge };
}
