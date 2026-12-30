// Format compact des sculptures : assez léger pour être envoyé et servi en une seule requête.
// « SCU1 », taille de l'en-tête, en-tête JSON, puis les tableaux. Le tout est compressé (gzip) quand le navigateur le permet.

/** Sculpture normalisée : posée sur y = 0, centrée en x et z, haute de 1. Sa face regarde vers +z. */
export type SculptureMesh = {
  position: Float32Array;
  normal: Float32Array;
  /** Ouverture de chaque sommet à la lumière ambiante : 255 à l'air libre, 0 au fond d'un creux. */
  ao: Uint8Array;
  uv: Float32Array | null;
  /** Couleurs sRVB du fichier, 3 octets par sommet. */
  color: Uint8Array | null;
  index: Uint32Array;
  /** Image de couleur (JPEG). */
  map: Uint8Array | null;
};
type Header = { v: number; i: number; lo: number[]; hi: number[]; uv: number[] | null; color: boolean; map: number };

/** Dimensions pour une hauteur de 1. */
export function meshBox({ position: p }: Pick<SculptureMesh, "position">) {
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
  return { lo, hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}

const through = async (data: BlobPart, t: GenericTransformStream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(t as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer());

export async function encode(m: SculptureMesh): Promise<Blob> {
  const v = m.position.length / 3;
  const { lo, hi } = meshBox(m);
  const q = (n: number, a: number, b: number) => Math.round(((n - a) / Math.max(1e-9, b - a)) * 65535);
  const position = new Uint16Array(v * 3 + (v % 2)); // aligné sur 4 octets
  for (let i = 0; i < v * 3; i++) position[i] = q(m.position[i], lo[i % 3], hi[i % 3]);
  const normal = new Int8Array(v * 4);
  for (let i = 0; i < v; i++) { for (let k = 0; k < 3; k++) normal[i * 4 + k] = Math.round(m.normal[i * 3 + k] * 127); normal[i * 4 + 3] = m.ao[i] - 128; }
  let range: number[] | null = null;
  const parts: ArrayBufferView[] = [position, normal, m.index];
  if (m.uv) {
    range = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < v; i++) for (const k of [0, 1]) { range[k] = Math.min(range[k], m.uv[i * 2 + k]); range[k + 2] = Math.max(range[k + 2], m.uv[i * 2 + k]); }
    const uv = new Uint16Array(v * 2);
    for (let i = 0; i < v * 2; i++) uv[i] = q(m.uv[i], range[i % 2], range[(i % 2) + 2]);
    parts.push(uv);
  }
  if (m.color) parts.push(m.color);
  if (m.map) parts.push(m.map);
  const header: Header = { v, i: m.index.length, lo, hi, uv: range, color: Boolean(m.color), map: m.map?.length ?? 0 };
  let json = JSON.stringify(header);
  while (json.length % 4) json += " ";
  const raw = new Blob(["SCU1", new Uint32Array([json.length]), json, ...(parts as BlobPart[])]);
  if (typeof CompressionStream === "undefined") return raw;
  return new Blob([await through(raw, new CompressionStream("gzip"))]);
}

export async function decode(buffer: ArrayBuffer): Promise<SculptureMesh> {
  let bytes = new Uint8Array(buffer);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = await through(buffer, new DecompressionStream("gzip"));
  const text = new TextDecoder();
  if (text.decode(bytes.subarray(0, 4)) !== "SCU1") throw new Error("sculpture illisible");
  const size = new DataView(bytes.buffer).getUint32(4, true);
  const h = JSON.parse(text.decode(bytes.subarray(8, 8 + size))) as Header;
  let at = 8 + size;
  const take = (n: number) => { const from = at; at += n; return from; };
  const position = new Float32Array(h.v * 3);
  const p = new Uint16Array(bytes.buffer, take((h.v * 3 + (h.v % 2)) * 2), h.v * 3);
  for (let i = 0; i < p.length; i++) position[i] = h.lo[i % 3] + (p[i] / 65535) * (h.hi[i % 3] - h.lo[i % 3]);
  const n = new Int8Array(bytes.buffer, take(h.v * 4), h.v * 4);
  const normal = new Float32Array(h.v * 3);
  const ao = new Uint8Array(h.v);
  for (let i = 0; i < h.v; i++) {
    const l = Math.hypot(n[i * 4], n[i * 4 + 1], n[i * 4 + 2]) || 1;
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = n[i * 4 + k] / l;
    ao[i] = n[i * 4 + 3] + 128;
  }
  const index = new Uint32Array(bytes.buffer, take(h.i * 4), h.i);
  let uv: Float32Array | null = null;
  if (h.uv) {
    const q = new Uint16Array(bytes.buffer, take(h.v * 4), h.v * 2);
    uv = new Float32Array(h.v * 2);
    for (let i = 0; i < q.length; i++) uv[i] = h.uv[i % 2] + (q[i] / 65535) * (h.uv[(i % 2) + 2] - h.uv[i % 2]);
  }
  const color = h.color ? bytes.slice(take(h.v * 3), at) : null;
  const map = h.map ? bytes.slice(take(h.map), at) : null;
  return { position, normal, ao, uv, color, index, map };
}

const cache = new Map<string, Promise<SculptureMesh>>();
/** Télécharge une sculpture. La même sert à l'aperçu, à la salle et à l'examen de près. */
export function loadSculpture(url: string) {
  let m = cache.get(url);
  if (!m) {
    m = fetch(url).then((r) => { if (!r.ok) throw new Error(`sculpture introuvable (${r.status})`); return r.arrayBuffer(); }).then(decode);
    cache.set(url, m);
    m.catch(() => cache.delete(url));
    if (cache.size > 24) cache.delete(cache.keys().next().value!);
  }
  return m;
}

/** Tourne la sculpture d'un quart de tour autour d'un axe, puis la repose au sol. */
export function quarterTurn(m: SculptureMesh, axis: "x" | "y" | "z"): SculptureMesh {
  const [a, b] = { x: [1, 2], y: [2, 0], z: [0, 1] }[axis];
  const spin = (src: Float32Array) => {
    const out = src.slice();
    for (let i = 0; i < out.length; i += 3) { out[i + a] = -src[i + b]; out[i + b] = src[i + a]; }
    return out;
  };
  return settle({ ...m, position: spin(m.position), normal: spin(m.normal) });
}

/** Pose sur le sol, centre et ramène à une hauteur de 1. */
export function settle<T extends Pick<SculptureMesh, "position">>(m: T): T {
  const { lo, hi, size } = meshBox(m);
  const k = 1 / Math.max(1e-9, size[1]);
  const [cx, cz] = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2];
  const p = m.position;
  for (let i = 0; i < p.length; i += 3) { p[i] = (p[i] - cx) * k; p[i + 1] = (p[i + 1] - lo[1]) * k; p[i + 2] = (p[i + 2] - cz) * k; }
  return m;
}
