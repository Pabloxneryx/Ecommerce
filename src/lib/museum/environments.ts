// Environnements : architecture, matériaux et ambiance d'une salle.
import { WALLS, floorNames, frameNames, lightingNames, limits, wallMaterials, type FloorId, type LightingId, type Room, type WallId, type WallMaterialId } from "./types";

export type EnvironmentId = "galerie" | "verriere" | "salon" | "atelier" | "beton" | "palais" | "chapelle" | "bois" | "orangerie" | "noire";

export type Environment = {
  name: string;
  text: string;
  /** Matière des murs, tant qu'on n'en choisit pas une autre. */
  wall: WallMaterialId;
  /** Réglages proposés quand on choisit cet environnement. */
  preset: { floor: FloorId; wallColor: string; lighting: LightingId; minHeight: number };
};

export const environments: Record<EnvironmentId, Environment> = {
  galerie: { name: "Galerie blanche", text: "Murs lisses, béton poli et plafond lumineux.", wall: "platre", preset: { floor: "beton", wallColor: "#eeedea", lighting: "jour", minHeight: 4 } },
  verriere: { name: "Musée à verrière", text: "Grande verrière, murs peints, corniche et parquet.", wall: "platre", preset: { floor: "parquet", wallColor: "#6d8078", lighting: "jour", minHeight: 4.6 } },
  salon: { name: "Salon classique", text: "Boiseries, moulures, parquet en chevrons et canapé de cuir.", wall: "platre", preset: { floor: "chevrons", wallColor: "#7d3f38", lighting: "jour", minHeight: 4.4 } },
  atelier: { name: "Ancien atelier", text: "Brique ancienne, poutres d'acier et ciel ouvert.", wall: "brique", preset: { floor: "beton", wallColor: "#8a6655", lighting: "jour", minHeight: 4.8 } },
  beton: { name: "Pavillon de béton", text: "Béton banché, fentes de lumière le long des murs et terrazzo.", wall: "beton-mur", preset: { floor: "terrazzo", wallColor: "#b0aea9", lighting: "jour", minHeight: 4.4 } },
  palais: { name: "Palais de marbre", text: "Marbre clair, pilastres, plafond à caissons et damier.", wall: "marbre", preset: { floor: "damier", wallColor: "#eeedea", lighting: "jour", minHeight: 5.2 } },
  chapelle: { name: "Chapelle", text: "Pierre ancienne, charpente de chêne et fente de lumière.", wall: "moellons", preset: { floor: "dalles", wallColor: "#d9d6cc", lighting: "jour", minHeight: 5.4 } },
  bois: { name: "Pavillon de bois", text: "Lames de cèdre, solives apparentes et lumière tamisée.", wall: "cedre", preset: { floor: "parquet", wallColor: "#eeedea", lighting: "jour", minHeight: 4 } },
  orangerie: { name: "Orangerie", text: "Toit de verre, murs à la chaux, tomettes et plantes.", wall: "chaux", preset: { floor: "tomettes", wallColor: "#eeedea", lighting: "jour", minHeight: 5 } },
  noire: { name: "Boîte noire", text: "Murs et plafond noirs : seules les œuvres sont éclairées.", wall: "platre", preset: { floor: "beton-noir", wallColor: "#2a2b2e", lighting: "soir", minHeight: 4 } },
};
export const environmentIds = Object.keys(environments) as EnvironmentId[];
export const isEnvironment = (v: unknown): v is EnvironmentId => typeof v === "string" && Object.hasOwn(environments, v);

type Walls = Pick<Room, "environment" | "wallColor" | "wallColors" | "wallMaterial" | "wallMaterials">;
/** Matière d'un mur et couleur de peinture (null si la matière garde sa teinte). Peindre un mur brut revient à l'enduire. */
export function wallSkin(room: Walls, wall?: WallId | null): { material: WallMaterialId; paint: string | null } {
  const material = (wall && room.wallMaterials[wall]) || room.wallMaterial || environments[room.environment].wall;
  const own = wall && room.wallColors[wall];
  if (wallMaterials[material].paint) return { material, paint: own || room.wallColor };
  return own ? { material: "platre", paint: own } : { material, paint: null };
}
/** Couleur visible d'un mur, pour les vues à plat. */
export const wallTone = (room: Walls, wall?: WallId | null) => { const { material, paint } = wallSkin(room, wall); return paint ?? wallMaterials[material].tone; };

/** Tout ce qui se choisit d'un bloc : à la création d'une visite, pour une salle ou pour toute l'exposition. */
export type Decor = Pick<Room, "environment" | "floor" | "wallColor" | "wallColors" | "wallMaterial" | "wallMaterials" | "lighting" | "frame">;

export const decorOf = ({ environment, floor, wallColor, wallColors, wallMaterial, wallMaterials, lighting, frame }: Decor): Decor => ({ environment, floor, wallColor, wallColors, wallMaterial, wallMaterials, lighting, frame });

/** Réglages conseillés d'un environnement. Le cadre choisi ne change pas. */
export function presetOf(id: EnvironmentId): Omit<Decor, "frame"> {
  const { floor, wallColor, lighting } = environments[id].preset;
  return { environment: id, floor, wallColor, wallColors: {}, wallMaterial: null, wallMaterials: {}, lighting };
}

/** Hauteur à donner à une salle qui change d'environnement : les petites salles restent basses, une verrière a besoin d'air. */
const raised = (room: Room, min: number) => Math.min(limits.height[1], Math.max(room.height, Math.min(min, room.height + 0.8)));

/** Applique un décor, même partiel. L'accrochage ne bouge pas ; un nouveau cadre s'applique à toutes les œuvres. */
export function applyDecor(room: Room, decor: Partial<Decor>): Room {
  const next = { ...room, ...decor };
  if (decor.environment) next.height = raised(room, environments[decor.environment].preset.minHeight);
  if (decor.frame) next.placements = room.placements.map((p) => ({ ...p, frame: decor.frame! }));
  return next;
}

const COLOR = /^#[0-9a-f]{6}$/i;
/** Ne garde que les réglages valides d'un décor reçu du navigateur. */
export function cleanDecor(input: unknown): Partial<Decor> {
  const d = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Partial<Decor> = {};
  const known = <K extends string>(names: Record<K, unknown>, v: unknown): v is K => typeof v === "string" && Object.hasOwn(names, v);
  if (isEnvironment(d.environment)) out.environment = d.environment;
  if (known(floorNames, d.floor)) out.floor = d.floor;
  if (known(lightingNames, d.lighting)) out.lighting = d.lighting;
  if (known(frameNames, d.frame)) out.frame = d.frame;
  if (typeof d.wallColor === "string" && COLOR.test(d.wallColor)) out.wallColor = d.wallColor;
  if (d.wallMaterial === null || known(wallMaterials, d.wallMaterial)) out.wallMaterial = d.wallMaterial;
  if (d.wallMaterials && typeof d.wallMaterials === "object") {
    const own = d.wallMaterials as Record<string, unknown>;
    out.wallMaterials = Object.fromEntries(WALLS.flatMap((w) => (known(wallMaterials, own[w]) ? [[w, own[w]]] : [])));
  }
  if (d.wallColors && typeof d.wallColors === "object") {
    const colors = d.wallColors as Record<string, unknown>;
    out.wallColors = Object.fromEntries(WALLS.filter((w) => typeof colors[w] === "string" && COLOR.test(colors[w])).map((w) => [w, colors[w] as string]));
  }
  return out;
}
