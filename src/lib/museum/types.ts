import type { EnvironmentId } from "./environments";

export type WallId = "N" | "E" | "S" | "W";
export type FrameId = "noir" | "bois" | "or" | "blanc" | "aucun";
export type FloorId = "parquet" | "chevrons" | "beton" | "marbre" | "terrazzo";
export type LightingId = "jour" | "soir";

export type Artist = { id: string; slug: string; name: string; dates: string; country: string; bio: string };

export type Work = {
  id: string;
  artistId: string | null;
  artistName: string | null;
  title: string;
  year: string;
  technique: string;
  widthCm: number;
  heightCm: number;
  description: string;
  credit: string;
  /** « demo:<nom> » pour une image livrée avec le site, sinon l'identifiant d'une image téléversée. */
  image: string;
};

/** x : centre de l'œuvre, en mètres depuis la gauche du mur vu de l'intérieur. y : centre, depuis le sol. */
export type Placement = { workId: string; wall: WallId; x: number; y: number; frame: FrameId };

export type Room = {
  id: string;
  name: string;
  text: string;
  environment: EnvironmentId;
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  floor: FloorId;
  lighting: LightingId;
  panelWall: WallId | null;
  panelX: number;
  placements: Placement[];
};

export type Exhibition = {
  id: string;
  slug: string;
  kind: "artiste" | "selection";
  artistId: string | null;
  title: string;
  subtitle: string;
  intro: string;
  published: boolean;
  rooms: Room[];
  works: Record<string, Work>;
};

export type MuseumSettings = { name: string; intro: string };

/** Ordre de visite : dans le sens horaire en entrant. */
export const WALLS: WallId[] = ["W", "N", "E", "S"];
export const wallNames: Record<WallId, string> = { W: "Mur de gauche", N: "Mur du fond", E: "Mur de droite", S: "Mur d'entrée" };
export const frameNames: Record<FrameId, string> = { noir: "Noir", bois: "Chêne", or: "Doré", blanc: "Blanc", aucun: "Sans cadre" };
export const frameColors: Record<FrameId, string> = { noir: "#1b1b1c", bois: "#8d6640", or: "#b18a45", blanc: "#eeece6", aucun: "#d9d5cc" };
export const floorNames: Record<FloorId, string> = { parquet: "Parquet à lames", chevrons: "Parquet en chevrons", beton: "Béton poli", marbre: "Marbre clair", terrazzo: "Terrazzo" };
export const floorTones: Record<FloorId, string> = { parquet: "#ab8561", chevrons: "#9e7852", beton: "#9e9c98", marbre: "#cec8be", terrazzo: "#bab6b0" };
export const lightingNames: Record<LightingId, string> = { jour: "Lumière du jour", soir: "Nocturne (spots)" };
export const wallColors = ["#e9e8e3", "#c3cbc9", "#50655f", "#274058", "#7c3a34", "#c2a15c", "#5b4a63", "#2a2b2e"];

export const limits = { width: [6, 24], depth: [6, 30], height: [3.2, 7] } as const;

export function imageUrl(image: string, size: "full" | "small" = "full") {
  if (image.startsWith("demo:")) return `/musee/demo/${image.slice(5)}${size === "small" ? "-s" : ""}.webp`;
  return `/api/musee/images/${image}${size === "small" ? "?taille=petite" : ""}`;
}

const cm = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
export const dimensions = (w: Pick<Work, "widthCm" | "heightCm">) => `${cm(w.heightCm)} × ${cm(w.widthCm)} cm`;
