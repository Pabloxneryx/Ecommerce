// Environnements : architecture, matériaux et ambiance d'une salle.
import type { FloorId, LightingId, Room } from "./types";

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

export const wallTone = (room: Pick<Room, "environment" | "wallColor">) => environments[room.environment].tone ?? room.wallColor;

export function applyEnvironment(room: Room, id: EnvironmentId): Room {
  const { floor, wallColor, lighting, minHeight } = environments[id].preset;
  return { ...room, environment: id, floor, wallColor, lighting, height: Math.max(room.height, minHeight) };
}
