// Matériaux photographiés (Poly Haven, CC0) éclairés par la carte de lumière de la salle.
import * as THREE from "three";
import type { FloorId, WallMaterialId } from "@/lib/museum/types";
import type { LightMap } from "./lighting";

export type SurfaceName = WallMaterialId | "parquet" | "chevrons" | "beton" | "terrazzo" | "damier" | "tomettes" | "moquette" | "chene" | "cuir";
type Spec = { size: number; albedo: [number, number, number]; rough: number; normal: number };

/** size : taille réelle du motif en mètres. albedo : couleur moyenne linéaire, pour les rebonds de lumière. */
export const surfaces: Record<SurfaceName, Spec> = {
  platre: { size: 3.2, albedo: [0.84, 0.84, 0.84], rough: 1, normal: 0.35 },
  "beton-mur": { size: 2.7, albedo: [0.44, 0.43, 0.4], rough: 0.9, normal: 1 },
  brique: { size: 3, albedo: [0.273, 0.185, 0.152], rough: 1, normal: 1.3 },
  parquet: { size: 1.7, albedo: [0.42, 0.24, 0.12], rough: 0.62, normal: 0.35 },
  chevrons: { size: 3.4, albedo: [0.35, 0.19, 0.083], rough: 2.4, normal: 0.35 },
  beton: { size: 2.5, albedo: [0.35, 0.34, 0.325], rough: 0.34, normal: 0.2 },
  marbre: { size: 1.5, albedo: [0.62, 0.59, 0.52], rough: 0.35, normal: 0.25 },
  terrazzo: { size: 2, albedo: [0.51, 0.49, 0.46], rough: 0.7, normal: 0.15 },
  chaux: { size: 4, albedo: [0.77, 0.77, 0.77], rough: 1, normal: 0.7 },
  "brique-peinte": { size: 1.8, albedo: [0.79, 0.79, 0.79], rough: 0.9, normal: 1 },
  pierre: { size: 3, albedo: [0.61, 0.53, 0.4], rough: 0.95, normal: 0.9 },
  moellons: { size: 2, albedo: [0.465, 0.39, 0.29], rough: 1.2, normal: 1.1 },
  cedre: { size: 1.3, albedo: [0.43, 0.23, 0.1], rough: 1, normal: 0.8 },
  noyer: { size: 1.1, albedo: [0.2, 0.096, 0.048], rough: 0.8, normal: 0.6 },
  corten: { size: 2.6, albedo: [0.207, 0.066, 0.026], rough: 1, normal: 0.7 },
  velours: { size: 0.9, albedo: [0.68, 0.68, 0.68], rough: 1.2, normal: 0.6 },
  ardoise: { size: 2.6, albedo: [0.083, 0.087, 0.094], rough: 0.95, normal: 0.7 },
  damier: { size: 2.4, albedo: [0.334, 0.319, 0.292], rough: 0.45, normal: 0.3 },
  tomettes: { size: 1.7, albedo: [0.375, 0.118, 0.055], rough: 0.7, normal: 0.6 },
  moquette: { size: 0.7, albedo: [0.55, 0.55, 0.55], rough: 1.3, normal: 0.9 },
  chene: { size: 1.2, albedo: [0.37, 0.21, 0.1], rough: 1, normal: 0.6 },
  cuir: { size: 0.4, albedo: [0.066, 0.026, 0.012], rough: 0.85, normal: 1 },
};

// Rendu des couleurs : fidèle jusqu'aux tons clairs, seules les hautes lumières sont adoucies.
// Les courbes livrées avec three.js assombrissent et saturent les peintures foncées.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `
vec3 CustomToneMapping( vec3 color ) {
  const float start = 0.76;
  color *= toneMappingExposure;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < start ) return color;
  float d = 1.0 - start;
  float next = 1.0 - d * d / ( peak + d - start );
  color *= next / peak;
  return mix( color, vec3( next ), 1.0 - 1.0 / ( 0.15 * ( peak - next ) + 1.0 ) );
}`);

/** Un sol : une matière et, au besoin, une teinte (lasure, béton coloré dans la masse) et un autre poli. */
export const floors: Record<FloorId, { surface: SurfaceName; tint: string; rough?: number }> = {
  parquet: { surface: "parquet", tint: "#ffffff" },
  "parquet-fonce": { surface: "parquet", tint: "#806f66" },
  chevrons: { surface: "chevrons", tint: "#ffffff" },
  "chevrons-fonces": { surface: "chevrons", tint: "#8c7c74" },
  beton: { surface: "beton", tint: "#ffffff" },
  "beton-noir": { surface: "beton", tint: "#74777b" },
  marbre: { surface: "marbre", tint: "#ffffff" },
  terrazzo: { surface: "terrazzo", tint: "#ffffff" },
  "terrazzo-noir": { surface: "terrazzo", tint: "#76746f" },
  "parquet-gris": { surface: "parquet", tint: "#c3cbd6" },
  resine: { surface: "platre", tint: "#eceae5", rough: 0.32 },
  damier: { surface: "damier", tint: "#ffffff" },
  dalles: { surface: "pierre", tint: "#f3f1ee", rough: 0.6 },
  ardoise: { surface: "ardoise", tint: "#ffffff", rough: 0.75 },
  tomettes: { surface: "tomettes", tint: "#d8cfcc" },
  moquette: { surface: "moquette", tint: "#94979b" },
  "moquette-rouge": { surface: "moquette", tint: "#8a3432" },
};

export type Mirror = { map: { value: THREE.Texture | null }; matrix: { value: THREE.Matrix4 }; on: { value: number } };

export class Materials {
  readonly mirror: Mirror = { map: { value: null }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 } };
  private textures = new Map<string, Promise<THREE.Texture>>();
  private ready = new Map<string, THREE.Texture>();
  private loader = new THREE.TextureLoader();

  constructor(private anisotropy: number) {}

  texture(file: string, color = false) {
    let t = this.textures.get(file);
    if (!t) {
      t = this.loader.loadAsync(`/musee/matieres/${file}.webp`).then((x) => {
        x.wrapS = x.wrapT = THREE.RepeatWrapping;
        x.anisotropy = this.anisotropy;
        if (color) x.colorSpace = THREE.SRGBColorSpace;
        this.ready.set(file, x);
        return x;
      });
      this.textures.set(file, t);
    }
    return t;
  }

  load(names: SurfaceName[]) {
    return Promise.all([...new Set(names)].flatMap((n) => [this.texture(n, true), this.texture(`${n}-n`), this.texture(`${n}-r`)]));
  }

  sky() { return this.ready.get("ciel") ?? null; }

  /** Matériau standard. Les coordonnées de texture des géométries sont en mètres. */
  standard(name: SurfaceName, tint: THREE.ColorRepresentation = 0xffffff) {
    const s = surfaces[name];
    const of = (file: string) => {
      const base = this.ready.get(file);
      if (!base) return null;
      const t = base.clone();
      t.repeat.setScalar(1 / s.size);
      return t;
    };
    return new THREE.MeshStandardMaterial({
      color: tint, map: of(name), normalMap: of(`${name}-n`), roughnessMap: of(`${name}-r`), roughness: s.rough,
      normalScale: new THREE.Vector2(s.normal, s.normal),
    });
  }

  /**
   * Remplace l'éclairage ambiant par la carte de lumière. Le relief (normales) est modulé par l'environnement capturé,
   * sinon briques et moulures paraîtraient plates.
   */
  lit(m: THREE.MeshStandardMaterial, lightMap: THREE.Texture, opt: { mirror?: boolean; wall?: THREE.Vector3 } = {}) {
    m.lightMap = lightMap;
    const reference = { value: opt.wall ?? new THREE.Vector3() };
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { mirrorMap: this.mirror.map, mirrorMatrix: this.mirror.matrix, mirrorOn: this.mirror.on, wallNormal: reference });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRoom;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvRoom = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRoom;\nuniform sampler2D mirrorMap;\nuniform mat4 mirrorMatrix;\nuniform float mirrorOn;\nuniform vec3 wallNormal;")
        .replace("#include <lights_fragment_maps>", `
          vec3 roomLight = texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity;
          #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
            ${opt.wall ? "vec3 flatNormal = normalize( ( viewMatrix * vec4( wallNormal, 0.0 ) ).xyz );" : "vec3 flatNormal = nonPerturbedNormal;"}
            float bent = dot( getIBLIrradiance( geometryNormal ), vec3( 0.33 ) );
            float plain = dot( getIBLIrradiance( flatNormal ), vec3( 0.33 ) );
            roomLight *= clamp( pow( bent / max( plain, 0.001 ), 1.4 ), 0.3, 2.2 );
            ${opt.wall ? "roomLight *= 1.0 - 0.45 * clamp( 1.0 - dot( nonPerturbedNormal, flatNormal ), 0.0, 1.0 );" : ""}
            ${opt.mirror ? `
            if ( mirrorOn > 0.5 ) {
              vec4 mc = mirrorMatrix * vec4( vRoom, 1.0 );
              vec3 bump = inverseTransformDirection( normal - nonPerturbedNormal, viewMatrix );
              vec2 muv = mc.xy / mc.w + clamp( bump.xz * 0.022, -0.006, 0.006 );
              float blur = material.roughness * material.roughness;
              float lod = clamp( 1.0 + blur * 14.0, 0.0, 6.0 );
              float spread = blur * 0.09 + 0.0012;
              vec3 sum = vec3( 0.0 );
              for ( int i = 0; i < 8; i ++ ) {
                float a = float( i ) * 2.39996;
                vec2 o = vec2( cos( a ), sin( a ) * 1.7 ) * sqrt( ( float( i ) + 0.5 ) / 8.0 ) * spread;
                sum += min( textureLod( mirrorMap, clamp( muv + o, 0.002, 0.998 ), lod ).rgb, vec3( 3.0 ) );
              }
              radiance += sum / 8.0;
            } else radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );`
            : "radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );"}
          #endif
          irradiance += roomLight;`);
    };
    m.customProgramCacheKey = () => `salle-${opt.mirror ? "m" : ""}${opt.wall ? "w" : ""}`;
    return m;
  }

  dispose() {
    this.ready.forEach((t) => t.dispose());
    this.ready.clear();
  }
}

/** Carte de lumière en demi-précision : filtrage linéaire disponible sur tous les appareils. */
export function lightTexture({ w, h, data }: LightMap) {
  const half = new Uint16Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    for (let k = 0; k < 3; k++) half[i * 4 + k] = THREE.DataUtils.toHalfFloat(Math.min(60, data[i * 3 + k]));
    half[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const t = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.channel = 1;
  t.needsUpdate = true;
  return t;
}
