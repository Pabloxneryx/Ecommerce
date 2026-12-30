// Lecture d'une sculpture : fichier .obj, avec ses couleurs (.mtl et images) s'il en a, ou le tout dans une archive .zip.
import { settle, type SculptureMesh } from "./format";
import type { ImportJob, ImportMaterial, ImportReply } from "./import.worker";

const base = (path: string) => path.replace(/\\/g, "/").split("/").pop()!.toLowerCase();
const isImage = (n: string) => /\.(jpe?g|png|webp)$/i.test(n);

/** Contenu utile d'une archive .zip, décompressé par le navigateur. */
async function unzip(zip: File): Promise<File[]> {
  const tail = new DataView(await zip.slice(Math.max(0, zip.size - 66_000)).arrayBuffer());
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("cette archive est illisible");
  const [count, size, start] = [tail.getUint16(end + 10, true), tail.getUint32(end + 12, true), tail.getUint32(end + 16, true)];
  const dir = new DataView(await zip.slice(start, start + size).arrayBuffer());
  const out: File[] = [];
  for (let i = 0, at = 0; i < count && at + 46 <= dir.byteLength; i++) {
    const [method, packed, n, extra, note, local] = [dir.getUint16(at + 10, true), dir.getUint32(at + 20, true), dir.getUint16(at + 28, true), dir.getUint16(at + 30, true), dir.getUint16(at + 32, true), dir.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, at + 46, n));
    at += 46 + n + extra + note;
    if (!/\.(obj|mtl|jpe?g|png|webp)$/i.test(name) || name.startsWith("__MACOSX")) continue;
    const head = new DataView(await zip.slice(local, local + 30).arrayBuffer());
    const from = local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    const body = zip.slice(from, from + packed);
    if (method !== 0 && method !== 8) throw new Error("cette archive utilise une compression inconnue. Envoyez directement le fichier .obj");
    out.push(new File([method ? await new Response(body.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob() : body], name));
  }
  return out;
}

type Mtl = Record<string, { color: [number, number, number] | null; map: string | null }>;
function readMtl(text: string): Mtl {
  const out: Mtl = {};
  let current: Mtl[string] | null = null;
  for (const line of text.split(/\r?\n/)) {
    const [key, ...rest] = line.trim().split(/\s+/);
    if (key === "newmtl") current = out[rest.join(" ")] = { color: null, map: null };
    else if (key === "Kd" && current && rest.length >= 3) current.color = rest.slice(0, 3).map((x) => Math.min(1, Math.max(0, Number(x) || 0))) as [number, number, number];
    else if (key?.toLowerCase() === "map_kd" && current) current.map = base(line.trim().slice(7).trim().replace(/^(-\S+\s+(-?[\d.]+\s+)*)+/, ""));
  }
  return out;
}

/** Range les images de couleur sur une seule planche carrée. */
async function atlas(images: (File | null)[], grid: number) {
  const side = 2048;
  const cell = side / grid;
  const c = document.createElement("canvas");
  c.width = c.height = side;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, side, side);
  ctx.imageSmoothingQuality = "high";
  for (const [i, f] of images.entries()) {
    if (!f) continue;
    const bmp = await createImageBitmap(f).catch(() => { throw new Error(`l'image ${f.name} est illisible`); });
    ctx.drawImage(bmp, (i % grid) * cell, Math.floor(i / grid) * cell, cell, cell);
    bmp.close();
  }
  for (const quality of [0.88, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", quality));
    if (blob && (blob.size < 1_900_000 || quality === 0.6)) return new Uint8Array(await blob.arrayBuffer());
  }
  return null;
}

export type Imported = { mesh: SculptureMesh; triangles: number; /** Le fichier apporte ses propres couleurs. */ colored: boolean };

export async function importSculpture(input: File[], onStep: (text: string) => void): Promise<Imported> {
  const files = (await Promise.all(input.map((f) => (/\.zip$/i.test(f.name) ? unzip(f) : [f])))).flat();
  const obj = files.filter((f) => /\.obj$/i.test(f.name)).sort((a, b) => b.size - a.size)[0];
  if (!obj) throw new Error(input.some((f) => /\.(stl|fbx|glb|gltf|ply|blend|3ds|stp|step)$/i.test(f.name)) ? "seul le format OBJ est accepté. Votre logiciel 3D peut l'exporter (Fichier, Exporter, Wavefront .obj)" : "aucun fichier .obj trouvé");
  const mtl = readMtl((await Promise.all(files.filter((f) => /\.mtl$/i.test(f.name)).map((f) => f.text()))).join("\n"));
  const images = files.filter((f) => isImage(f.name));
  const named = (n: string | null) => (n ? images.find((f) => base(f.name) === n || base(f.name).replace(/\.\w+$/, "") === n.replace(/\.\w+$/, "")) ?? null : null);
  const used = [...new Set(Object.values(mtl).map((m) => named(m.map)).filter((f): f is File => f !== null))].slice(0, 15);
  // Sans fichier .mtl, une image jointe couvre toute la sculpture. Les cartes techniques (relief, brillance) sont écartées.
  if (!used.length && images.length) {
    const colors = images.filter((f) => !/(normal|nor|nrm|rough|gloss|metal|spec|bump|disp|height|ao|occlusion|orm|arm)[^a-z]/i.test(base(f.name)));
    const best = colors.find((f) => /(diff|albedo|color|colour|base|tex)/i.test(f.name)) ?? colors[0];
    if (best) { used.push(best); for (const m of Object.values(mtl)) m.map ??= base(best.name); }
  }
  const materials: Record<string, ImportMaterial> = {};
  const blank = used.length > 0 && Object.values(mtl).some((m) => !named(m.map)) ? used.length : -1;
  for (const [name, m] of Object.entries(mtl)) {
    const tile = used.indexOf(named(m.map)!);
    materials[name] = { color: tile >= 0 ? null : m.color, tile: tile >= 0 ? tile : blank };
  }
  const sheet: (File | null)[] = blank >= 0 ? [...used, null] : used;
  const grid = Math.ceil(Math.sqrt(sheet.length));
  const fallback: ImportMaterial = { color: null, tile: blank >= 0 && Object.keys(mtl).length ? blank : 0 };

  const { mesh, triangles } = await new Promise<{ mesh: SculptureMesh; triangles: number }>((ok, ko) => {
    const worker = new Worker(new URL("./import.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = () => { worker.terminate(); ko(new Error("le modèle n'a pas pu être lu par ce navigateur")); };
    worker.onmessage = ({ data }: MessageEvent<ImportReply>) => {
      if ("step" in data) return onStep(data.step);
      worker.terminate();
      if ("error" in data) ko(new Error(data.error)); else ok(data);
    };
    worker.postMessage({ file: obj, materials, grid, fallback } satisfies ImportJob);
  });
  if (mesh.uv && sheet.length) mesh.map = await atlas(sheet, grid);
  if (!mesh.map) mesh.uv = null;
  // Toutes les matières d'une même couleur par défaut : ce n'est pas une vraie couleur.
  if (mesh.color && !mesh.map && mesh.color.every((c, i) => Math.abs(c - mesh.color![i % 3]) < 3 && Math.abs(c - mesh.color![0]) < 3)) mesh.color = null;
  return { mesh: settle(mesh), triangles, colored: Boolean(mesh.map || mesh.color) };
}
