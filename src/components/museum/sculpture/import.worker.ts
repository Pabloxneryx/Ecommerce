// Prépare une sculpture à partir d'un fichier OBJ, hors du fil principal : lecture, soudure, simplification, normales et ombres propres.
import * as THREE from "three";
import { MeshBVH, SAH } from "three-mesh-bvh";
import { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { settle, type SculptureMesh } from "./format";

export type ImportMaterial = { color: [number, number, number] | null; /** Case dans la planche d'images, ou -1. */ tile: number };
export type ImportJob = { file: Blob; materials: Record<string, ImportMaterial>; /** Images par côté de la planche : 0 sans image. */ grid: number; fallback: ImportMaterial };
export type ImportReply = { step: string } | { error: string } | { mesh: SculptureMesh; triangles: number };

const MAX_TRIANGLES = 80_000;
const scope = self as unknown as { onmessage: (e: MessageEvent<ImportJob>) => void; postMessage: (m: ImportReply, t?: Transferable[]) => void };

class Grow<T extends Float64Array | Uint32Array | Int32Array> {
  length = 0;
  constructor(public data: T, private make: (n: number) => T) {}
  push(v: number) {
    if (this.length === this.data.length) { const next = this.make(this.data.length * 2); next.set(this.data as never); this.data = next; }
    this.data[this.length++] = v;
  }
  done() { return this.data.subarray(0, this.length) as T; }
}
const floats = () => new Grow(new Float64Array(1 << 16), (n) => new Float64Array(n));
const ints = () => new Grow(new Int32Array(1 << 16), (n) => new Int32Array(n));

/** Lecture ligne à ligne : un scan de plusieurs centaines de Mo n'est jamais entier en mémoire sous forme de texte. */
async function readObj(file: Blob) {
  const [v, vt, rgb, corners, mats] = [floats(), floats(), floats(), ints(), ints()];
  const names: string[] = [""];
  let mat = 0;
  const line = (s: string) => {
    const c = s.charCodeAt(0);
    if (c === 118) { // v
      const t = s.split(/\s+/);
      if (t[0] === "v") {
        v.push(+t[1]); v.push(+t[2]); v.push(+t[3]);
        if (t.length >= 7 && t[6] !== "") {
          while (rgb.length < v.length - 3) rgb.push(1);
          rgb.push(+t[4]); rgb.push(+t[5]); rgb.push(+t[6]);
        }
      } else if (t[0] === "vt") { vt.push(+t[1]); vt.push(t[2] === undefined ? 0 : +t[2]); }
    } else if (c === 102) { // f
      const t = s.split(/\s+/);
      const face: [number, number][] = [];
      for (let i = 1; i < t.length; i++) {
        if (!t[i]) continue;
        const [a, b] = t[i].split("/");
        const [p, u] = [+a, b ? +b : 0];
        face.push([p < 0 ? v.length / 3 + p : p - 1, u < 0 ? vt.length / 2 + u : u - 1]);
      }
      for (let i = 2; i < face.length; i++) { for (const [p, u] of [face[0], face[i - 1], face[i]]) { corners.push(p); corners.push(u); } mats.push(mat); }
      if (mats.length > 9_000_000) throw new Error("ce modèle est trop détaillé (plus de 9 millions de triangles). Allégez-le dans votre logiciel 3D");
    } else if (c === 117 && s.startsWith("usemtl")) {
      const name = s.slice(6).trim();
      mat = names.indexOf(name);
      if (mat < 0) mat = names.push(name) - 1;
    }
  };
  const reader = file.stream().pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array<ArrayBuffer>>).getReader();
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read();
    const text = rest + (value ?? "");
    const end = done ? text.length : text.lastIndexOf("\n") + 1;
    rest = text.slice(end);
    for (let at = 0; at < end;) {
      let to = text.indexOf("\n", at);
      if (to < 0 || to > end) to = end;
      let s = text.slice(at, to);
      const c = s.charCodeAt(0);
      if (c === 32 || c === 9 || c === 13) s = s.trim();
      line(s.charCodeAt(s.length - 1) === 13 ? s.slice(0, -1) : s);
      at = to + 1;
    }
    if (done) break;
  }
  return { v: v.done(), vt: vt.done(), rgb: rgb.length ? rgb.done() : null, corners: corners.done(), mats: mats.done(), names };
}

/** Réunit les points confondus : beaucoup de fichiers répètent chaque sommet. Rend le numéro de chaque point d'origine. */
function weld(p: Float32Array) {
  const n = p.length / 3;
  let size = 1;
  while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const ids = new Uint32Array(n);
  const grid = 2 ** 20; // la sculpture mesure environ une unité
  let count = 0;
  const first: number[] = [];
  const cell = new Int32Array(n * 3);
  for (let i = 0; i < n * 3; i++) cell[i] = Math.round(p[i] * grid);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [cell[i * 3], cell[i * 3 + 1], cell[i * 3 + 2]];
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
    for (h = (h ^ (h >>> 15)) & (size - 1); ; h = (h + 1) & (size - 1)) {
      const j = table[h];
      if (j < 0) { table[h] = i; first.push(i); ids[i] = count++; break; }
      if (cell[j * 3] === x && cell[j * 3 + 1] === y && cell[j * 3 + 2] === z) { ids[i] = ids[j]; break; }
    }
  }
  return { ids, count, first };
}

async function prepare({ file, materials, grid, fallback }: ImportJob): Promise<{ mesh: SculptureMesh; triangles: number }> {
  scope.postMessage({ step: "Lecture du fichier" });
  const obj = await readObj(file);
  const triangles = obj.mats.length;
  const points = obj.v.length / 3;
  if (!triangles) throw new Error("ce fichier ne contient pas de surface. Exportez votre sculpture en maillage (faces)");
  scope.postMessage({ step: triangles > MAX_TRIANGLES ? `Simplification de ${triangles.toLocaleString("fr-FR")} triangles` : "Préparation du modèle" });
  await new Promise((ok) => setTimeout(ok));

  // Échelle : les seuls points utilisés comptent.
  const raw = new Float32Array(points * 3);
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < obj.corners.length; i += 2) {
    const p = obj.corners[i];
    if (p < 0 || p >= points) throw new Error("ce fichier est incomplet : une face renvoie à un point absent");
    for (let k = 0; k < 3; k++) { const x = obj.v[p * 3 + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
  }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  if (!(span > 0) || !Number.isFinite(span)) throw new Error("ce fichier contient des coordonnées illisibles");
  for (let i = 0; i < raw.length; i++) raw[i] = (obj.v[i] - lo[i % 3]) / span;

  // Un sommet = un point, une coordonnée d'image et, s'il y en a plusieurs, une matière.
  const { ids, first } = weld(raw);
  const textured = grid > 0 && obj.vt.length > 0;
  const looks = obj.names.map((n) => materials[n] ?? fallback);
  const tinted = !obj.rgb && looks.some((l) => l.color);
  const split = textured || tinted;
  const [vt, kinds] = [obj.vt.length / 2 + 1, obj.names.length];
  const known = new Map<number, number>();
  const [pos, uv, col, point] = [floats(), floats(), floats(), ints()];
  let index = new Uint32Array(triangles * 3);
  let at = 0;
  const vertex = (corner: number, mat: number, du: number, dv: number) => {
    const p = obj.corners[corner * 2];
    const u = textured ? obj.corners[corner * 2 + 1] : -1;
    const id = ids[p];
    // Les images rangées dans une planche peuvent décaler les coordonnées : la clé en tient compte.
    const whole = split ? (id * vt + u + 1) * kinds + mat : id;
    const key = grid > 1 ? whole * 9 + (((du % 3) + 3) % 3) * 3 + (((dv % 3) + 3) % 3) : whole;
    let n = known.get(key);
    if (n !== undefined) return n;
    n = pos.length / 3;
    if (n > 15_000_000) throw new Error("ce modèle est trop détaillé. Allégez-le dans votre logiciel 3D");
    known.set(key, n);
    for (let k = 0; k < 3; k++) pos.push(raw[first[id] * 3 + k]);
    point.push(id);
    if (textured) {
      let [x, y] = u >= 0 ? [obj.vt[u * 2], obj.vt[u * 2 + 1]] : [0.5, 0.5];
      if (grid > 1) {
        const tile = Math.max(0, looks[mat].tile);
        const inside = (t: number) => Math.min(0.995, Math.max(0.005, t));
        [x, y] = [((tile % grid) + inside(x - du)) / grid, 1 - (Math.floor(tile / grid) + 1 - inside(y - dv)) / grid];
      }
      uv.push(x); uv.push(y);
    }
    if (obj.rgb) for (let k = 0; k < 3; k++) col.push(obj.rgb[p * 3 + k] ?? 1);
    else if (tinted) { const c = looks[mat].color ?? [1, 1, 1]; for (let k = 0; k < 3; k++) col.push(c[k]); }
    return n;
  };
  for (let t = 0; t < triangles; t++) {
    const mat = obj.mats[t];
    let [du, dv] = [0, 0];
    if (textured && grid > 1) {
      const min = (k: number) => Math.min(...[0, 1, 2].map((c) => { const u = obj.corners[(t * 3 + c) * 2 + 1]; return u >= 0 ? obj.vt[u * 2 + k] : 0; }));
      [du, dv] = [Math.floor(min(0) + 1e-4), Math.floor(min(1) + 1e-4)];
    }
    const [a, b, c] = [0, 1, 2].map((k) => vertex(t * 3 + k, mat, du, dv));
    if (ids[obj.corners[t * 6]] === ids[obj.corners[t * 6 + 2]] || ids[obj.corners[t * 6 + 2]] === ids[obj.corners[t * 6 + 4]] || ids[obj.corners[t * 6]] === ids[obj.corners[t * 6 + 4]]) continue;
    index[at++] = a; index[at++] = b; index[at++] = c;
  }
  known.clear();
  index = index.slice(0, at);
  if (!index.length) throw new Error("ce fichier ne contient que des surfaces vides");
  const position = Float32Array.from(pos.done());
  const points2 = point.done();

  if (index.length / 3 > MAX_TRIANGLES) {
    await MeshoptSimplifier.ready;
    index = new Uint32Array(MeshoptSimplifier.simplify(index, position, 3, MAX_TRIANGLES * 3, 1, ["Prune"])[0]);
    // Un maillage très morcelé résiste à la simplification fidèle : on l'allège plus franchement.
    if (index.length / 3 > MAX_TRIANGLES * 1.6) index = new Uint32Array(MeshoptSimplifier.simplifySloppy(index, position, 3, null, MAX_TRIANGLES * 3, 1)[0]);
  }

  // Volume négatif : les faces sont tournées vers l'intérieur.
  let volume = 0;
  const P = (i: number, k: number) => position[i * 3 + k] - 0.5;
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    volume += P(a, 0) * (P(b, 1) * P(c, 2) - P(b, 2) * P(c, 1)) + P(a, 1) * (P(b, 2) * P(c, 0) - P(b, 0) * P(c, 2)) + P(a, 2) * (P(b, 0) * P(c, 1) - P(b, 1) * P(c, 0));
  }
  if (volume < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];

  // Normales : lisses, sauf au passage d'une arête franche.
  const faces = index.length / 3;
  const face = new Float32Array(faces * 3);
  const around = new Map<number, number[]>();
  for (let t = 0; t < faces; t++) {
    const [a, b, c] = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]];
    const [ux, uy, uz, wx, wy, wz] = [P(b, 0) - P(a, 0), P(b, 1) - P(a, 1), P(b, 2) - P(a, 2), P(c, 0) - P(a, 0), P(c, 1) - P(a, 1), P(c, 2) - P(a, 2)];
    face.set([uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], t * 3);
    for (const v of [a, b, c]) { const id = points2[v]; const l = around.get(id); if (l) l.push(t); else around.set(id, [t]); }
  }
  const length = (t: number) => Math.hypot(face[t * 3], face[t * 3 + 1], face[t * 3 + 2]) || 1e-20;
  const crease = Math.cos(THREE.MathUtils.degToRad(52));
  const made = new Map<number, number[]>();
  const out = { source: [] as number[], normal: [] as number[] };
  const final = new Uint32Array(index.length);
  for (let i = 0; i < index.length; i++) {
    const t = Math.floor(i / 3);
    const v = index[i];
    const lt = length(t);
    const n = [0, 0, 0];
    for (const o of around.get(points2[v])!) {
      const dot = (face[t * 3] * face[o * 3] + face[t * 3 + 1] * face[o * 3 + 1] + face[t * 3 + 2] * face[o * 3 + 2]) / (lt * length(o));
      if (o === t || dot > crease) for (let k = 0; k < 3; k++) n[k] += face[o * 3 + k];
    }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (let k = 0; k < 3; k++) n[k] /= l;
    const twins = made.get(v) ?? [];
    let id = twins.find((w) => n[0] * out.normal[w * 3] + n[1] * out.normal[w * 3 + 1] + n[2] * out.normal[w * 3 + 2] > 0.999);
    if (id === undefined) { id = out.source.push(v) - 1; out.normal.push(...n); twins.push(id); made.set(v, twins); }
    final[i] = id;
  }
  const count = out.source.length;
  const pick = (src: ArrayLike<number>, k: number) => { const r = new Float32Array(count * k); out.source.forEach((v, i) => { for (let j = 0; j < k; j++) r[i * k + j] = src[v * k + j]; }); return r; };
  const mesh: SculptureMesh = settle({
    position: pick(position, 3), normal: new Float32Array(out.normal), ao: new Uint8Array(count).fill(255), index: final, map: null,
    uv: textured ? pick(uv.done(), 2) : null, color: null,
  });
  if (col.length) {
    const c = pick(col.done(), 3);
    const top = c.reduce((m, x) => Math.max(m, x), 0) > 1.01 ? 1 : 255; // certains logiciels écrivent de 0 à 255
    mesh.color = Uint8Array.from(c, (x) => Math.min(255, Math.max(0, Math.round(x * top))));
  }

  scope.postMessage({ step: "Calcul des ombres" });
  occlusion(mesh);
  return { mesh, triangles };
}

/** Ombre propre : part du ciel visible depuis chaque sommet, sol compris. C'est elle qui donne leur profondeur aux creux. */
function occlusion(m: SculptureMesh) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(m.position, 3));
  g.setIndex(new THREE.BufferAttribute(m.index.slice(), 1));
  const bvh = new MeshBVH(g, { strategy: SAH });
  const count = m.ao.length;
  const rays = Math.max(12, Math.min(40, Math.round(1_600_000 / count)));
  const reach = 0.45;
  const ray = new THREE.Ray();
  const n = new THREE.Vector3();
  const basis = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 0, 1);
  const dirs = Array.from({ length: rays }, (_, i) => { const r = Math.sqrt((i + 0.5) / rays); const a = i * 2.399963; return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)); });
  for (let i = 0; i < count; i++) {
    n.fromArray(m.normal, i * 3);
    basis.setFromUnitVectors(up, n);
    let open = 0;
    for (const d of dirs) {
      ray.direction.copy(d).applyQuaternion(basis);
      ray.origin.fromArray(m.position, i * 3).addScaledVector(n, 0.0015);
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, reach);
      let far = hit ? hit.distance : Infinity;
      if (ray.direction.y < -0.001) far = Math.min(far, ray.origin.y / -ray.direction.y);
      open += Math.min(1, far / reach) ** 0.7;
    }
    m.ao[i] = Math.round((open / rays) * 255);
  }
}

scope.onmessage = async ({ data }) => {
  try {
    const reply = await prepare(data);
    const { mesh: m } = reply;
    scope.postMessage(reply, [m.position, m.normal, m.ao, m.index, ...(m.uv ? [m.uv] : []), ...(m.color ? [m.color] : [])].map((a) => a.buffer as ArrayBuffer));
  } catch (e) {
    scope.postMessage({ error: e instanceof RangeError ? "ce modèle est trop lourd pour la mémoire de cet appareil" : (e as Error).message });
  }
};
