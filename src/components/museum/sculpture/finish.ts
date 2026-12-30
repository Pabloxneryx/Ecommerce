// Matières des sculptures. La teinte est calculée sommet par sommet : veines, patine dans les creux, arêtes polies.
import * as THREE from "three";
import type { FinishId } from "@/lib/museum/types";
import type { SculptureMesh } from "./format";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (a: Rgb, b: Rgb, t: number): Rgb => { const k = Math.min(1, Math.max(0, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };

function cell(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
/** Bruit continu dans l'espace, de 0 à 1. */
function noise(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [s(x - i), s(y - j), s(z - k)];
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const row = (dy: number, dz: number) => l(cell(i, j + dy, k + dz), cell(i + 1, j + dy, k + dz), u);
  return l(l(row(0, 0), row(1, 0), v), l(row(0, 1), row(1, 1), v), w);
}
const clouds = (x: number, y: number, z: number) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

/** ao : de 0 (creux) à 1 (à l'air libre). x, y, z en mètres. */
type Look = { rough: number; metal: number; at: (ao: number, x: number, y: number, z: number) => Rgb };
const C = {
  marble: rgb("#ece9e2"), vein: rgb("#a9a8a8"), plaster: rgb("#f0eee8"), dust: rgb("#cfc8ba"), stone: rgb("#c2b397"), stone2: rgb("#9d8c70"), clay: rgb("#b9694a"), clay2: rgb("#8c4831"),
  bronze: rgb("#6e5136"), bronzeDark: rgb("#2a211a"), verdigris: rgb("#4d6b5c"), gold: rgb("#d9b160"), goldDark: rgb("#6d4b1e"), iron: rgb("#3b3c3e"), ironDark: rgb("#17181a"), wood: rgb("#9a6a41"), wood2: rgb("#5f3c22"),
};
const looks: Record<Exclude<FinishId, "origine">, Look> = {
  marbre: { rough: 0.36, metal: 0, at: (ao, x, y, z) => {
    const warp = clouds(x * 3, y * 3, z * 3) * 2.2;
    const v = 1 - Math.abs(Math.sin((x * 1.1 + y * 1.9 + z * 0.8) * 4 + warp * 3));
    return mix(mix(C.marble, C.vein, v ** 9 * 0.55 + (clouds(x * 6, y * 6, z * 6) - 0.5) * 0.22), C.dust, (0.55 - ao) * 0.6);
  } },
  platre: { rough: 0.92, metal: 0, at: (ao, x, y, z) => mix(C.plaster, C.dust, (0.5 - ao) * 0.5 + (clouds(x * 9, y * 9, z * 9) - 0.5) * 0.12) },
  pierre: { rough: 0.95, metal: 0, at: (ao, x, y, z) => mix(C.stone, C.stone2, (clouds(x * 7, y * 14, z * 7) - 0.35) * 0.8 + (0.6 - ao) * 0.7) },
  "terre-cuite": { rough: 0.86, metal: 0, at: (ao, x, y, z) => mix(C.clay, C.clay2, (clouds(x * 8, y * 8, z * 8) - 0.45) * 0.8 + (0.6 - ao) * 0.7) },
  bronze: { rough: 0.38, metal: 0.82, at: (ao, x, y, z) => {
    const n = clouds(x * 10, y * 10, z * 10);
    return mix(mix(C.bronzeDark, C.bronze, (ao - 0.25) * 1.5 + (n - 0.5) * 0.5), C.verdigris, (0.42 - ao) * 1.1 + (n - 0.62) * 0.5);
  } },
  laiton: { rough: 0.27, metal: 0.92, at: (ao, x, y, z) => mix(C.goldDark, C.gold, (ao - 0.12) * 1.6 + (clouds(x * 12, y * 12, z * 12) - 0.5) * 0.2) },
  fonte: { rough: 0.55, metal: 0.6, at: (ao, x, y, z) => mix(C.ironDark, C.iron, ao * 0.9 + (clouds(x * 14, y * 14, z * 14) - 0.5) * 0.4) },
  bois: { rough: 0.6, metal: 0, at: (ao, x, y, z) => {
    const ring = Math.hypot(x + clouds(x * 4, y * 1.2, z * 4) * 0.05, z + 0.13) * 46;
    return mix(C.wood, C.wood2, 0.5 + Math.sin(ring * 2) * 0.22 + (noise(x * 160, y * 6, z * 160) - 0.5) * 0.5 + (0.5 - ao) * 0.6 - 0.2);
  } },
};
const PLAIN: Look = { rough: 0.62, metal: 0, at: (ao, x, y, z) => mix(rgb0, C.stone2, (0.5 - ao) * 0.4 + (clouds(x * 8, y * 8, z * 8) - 0.5) * 0.1) };
const rgb0 = rgb("#cbc6bb");

/** Géométrie à l'échelle réelle (height en mètres), avec sa teinte. */
export function sculptureGeometry(m: SculptureMesh, finish: FinishId, height: number) {
  const g = new THREE.BufferGeometry();
  const count = m.ao.length;
  const position = m.position.map((x) => x * height);
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(m.normal, 3));
  g.setAttribute("ao", new THREE.BufferAttribute(m.ao, 1, true));
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  const color = new Float32Array(count * 3);
  const own = finish === "origine";
  if (own && m.map) { color.fill(1); g.setAttribute("uv", new THREE.BufferAttribute(m.uv!, 2)); if (m.color) tint(m.color, color); }
  else if (own && m.color) tint(m.color, color);
  else {
    const look = own ? PLAIN : looks[finish];
    for (let i = 0; i < count; i++) color.set(look.at(m.ao[i] / 255, position[i * 3], position[i * 3 + 1], position[i * 3 + 2]), i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  return g;
}
function tint(from: Uint8Array, to: Float32Array) {
  const c = new THREE.Color();
  for (let i = 0; i < from.length; i += 3) c.setRGB(from[i] / 255, from[i + 1] / 255, from[i + 2] / 255, THREE.SRGBColorSpace).toArray(to, i);
}

/** Lumières dirigées propres aux sculptures : dir pointe vers la source (repère du monde), color est un éclairement. */
export type Keys = { dir: THREE.Vector3; color: THREE.Color }[];

/** Ajoute à un matériau deux projecteurs et, pour une sculpture, son ombre propre. Le reste vient de la capture de la salle. */
export function keyed(m: THREE.MeshStandardMaterial, keys: Keys, ao: boolean) {
  const uniforms = { keyDir: { value: keys.map((k) => k.dir) }, keyColor: { value: keys.map((k) => k.color) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    if (ao) {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float ao;\nvarying float vOpen;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOpen = ao;");
    }
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec3 keyDir[ ${keys.length} ];\nuniform vec3 keyColor[ ${keys.length} ];\n${ao ? "varying float vOpen;" : "const float vOpen = 1.0;"}`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        for ( int i = 0; i < ${keys.length}; i ++ ) {
          IncidentLight key;
          key.direction = normalize( ( viewMatrix * vec4( keyDir[ i ], 0.0 ) ).xyz );
          key.color = keyColor[ i ] * smoothstep( 0.1, 0.65, vOpen );
          key.visible = true;
          RE_Direct( key, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
        }`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= vOpen;
        reflectedLight.indirectSpecular *= mix( vOpen * vOpen, 1.0, 0.15 );`);
  };
  m.customProgramCacheKey = () => `sculpture-${keys.length}${ao ? "a" : ""}`;
  return m;
}

/** Matériau d'une sculpture. L'image de couleur éventuelle est à libérer avec lui. */
export async function sculptureMaterial(m: SculptureMesh, finish: FinishId) {
  const look = finish === "origine" ? PLAIN : looks[finish];
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: look.rough, metalness: look.metal, side: THREE.DoubleSide });
  if (finish === "origine" && m.map) {
    const url = URL.createObjectURL(new Blob([m.map as BlobPart], { type: "image/jpeg" }));
    const t = await new THREE.TextureLoader().loadAsync(url).finally(() => URL.revokeObjectURL(url));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    material.map = t;
    material.addEventListener("dispose", () => t.dispose());
  }
  return material;
}
