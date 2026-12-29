// Environnements : architecture, matériaux et ambiance d'une salle.
import { WALLS, floorNames, frameNames, lightingNames, type FloorId, type LightingId, type Room, type WallId } from "./types";

export type EnvironmentId = "galerie" | "verriere" | "salon" | "atelier" | "beton";

export type Environment = {
  name: string;
  text: string;
  /** Matière des murs. Seul l'enduit prend la couleur choisie dans l'éditeur. */
  wall: "platre" | "brique" | "beton-mur";
  /** Teinte moyenne, pour les vues à plat. */
  tone: string | null;
  /** Réglages proposés quand on choisit cet environnement. */
  preset: { floor: FloorId; wallColor: string; lighting: LightingId; minHeight: number };
};

export const environments: Record<EnvironmentId, Environment> = {
  galerie: { name: "Galerie blanche", text: "Murs lisses, béton poli et plafond lumineux.", wall: "platre", tone: null, preset: { floor: "beton", wallColor: "#eeedea", lighting: "jour", minHeight: 4 } },
  verriere: { name: "Musée à verrière", text: "Grande verrière, murs peints, corniche et parquet.", wall: "platre", tone: null, preset: { floor: "parquet", wallColor: "#6d8078", lighting: "jour", minHeight: 4.6 } },
  salon: { name: "Salon classique", text: "Boiseries, moulures, parquet en chevrons et canapé de cuir.", wall: "platre", tone: null, preset: { floor: "chevrons", wallColor: "#7d3f38", lighting: "jour", minHeight: 4.4 } },
  atelier: { name: "Ancien atelier", text: "Brique ancienne, poutres d'acier et ciel ouvert.", wall: "brique", tone: "#8b746a", preset: { floor: "beton", wallColor: "#8a6655", lighting: "jour", minHeight: 4.8 } },
  beton: { name: "Pavillon de béton", text: "Béton banché, fentes de lumière le long des murs et terrazzo.", wall: "beton-mur", tone: "#b0aea9", preset: { floor: "terrazzo", wallColor: "#b0aea9", lighting: "jour", minHeight: 4.4 } },
};
export const environmentIds = Object.keys(environments) as EnvironmentId[];
export const isEnvironment = (v: unknown): v is EnvironmentId => typeof v === "string" && Object.hasOwn(environments, v);

/** Couleur visible d'un mur : la sienne, sinon la matière du décor, sinon la couleur de la salle. */
export const wallTone = (room: Pick<Room, "environment" | "wallColor" | "wallColors">, wall?: WallId | null) =>
  (wall && room.wallColors[wall]) || environments[room.environment].tone || room.wallColor;

/** Tout ce qui se choisit d'un bloc : à la création d'une visite, pour une salle ou pour toute l'exposition. */
export type Decor = Pick<Room, "environment" | "floor" | "wallColor" | "wallColors" | "lighting" | "frame">;

export const decorOf = ({ environment, floor, wallColor, wallColors, lighting, frame }: Decor): Decor => ({ environment, floor, wallColor, wallColors, lighting, frame });

/** Réglages conseillés d'un environnement. Le cadre choisi ne change pas. */
export function presetOf(id: EnvironmentId): Omit<Decor, "frame"> {
  const { floor, wallColor, lighting } = environments[id].preset;
  return { environment: id, floor, wallColor, wallColors: {}, lighting };
}

/** Applique un décor, même partiel. L'accrochage ne bouge pas ; un nouveau cadre s'applique à toutes les œuvres. */
export function applyDecor(room: Room, decor: Partial<Decor>): Room {
  const next = { ...room, ...decor };
  if (decor.environment) next.height = Math.max(room.height, environments[decor.environment].preset.minHeight);
  if (decor.frame) next.placements = room.placements.map((p) => ({ ...p, frame: decor.frame! }));
  return next;
}

const COLOR = /^#[0-9a-f]{6}$/i;
/** Ne garde que les réglages valides d'un décor reçu du navigateur. */
export function cleanDecor(input: unknown): Partial<Decor> {
  const d = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Partial<Decor> = {};
  const known = <K extends string>(names: Record<K, string>, v: unknown): v is K => typeof v === "string" && Object.hasOwn(names, v);
  if (isEnvironment(d.environment)) out.environment = d.environment;
  if (known(floorNames, d.floor)) out.floor = d.floor;
  if (known(lightingNames, d.lighting)) out.lighting = d.lighting;
  if (known(frameNames, d.frame)) out.frame = d.frame;
  if (typeof d.wallColor === "string" && COLOR.test(d.wallColor)) out.wallColor = d.wallColor;
  if (d.wallColors && typeof d.wallColors === "object") {
    const colors = d.wallColors as Record<string, unknown>;
    out.wallColors = Object.fromEntries(WALLS.filter((w) => typeof colors[w] === "string" && COLOR.test(colors[w])).map((w) => [w, colors[w] as string]));
  }
  return out;
}
