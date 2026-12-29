import type { EnvironmentId } from "./environments";

export type WallId = "N" | "E" | "S" | "W";
export type FrameId = "noir" | "blanc" | "bois" | "noyer" | "or" | "baroque" | "argent" | "caisse" | "passe" | "aucun";
export type FloorId = "parquet" | "parquet-fonce" | "chevrons" | "chevrons-fonces" | "beton" | "beton-noir" | "marbre" | "terrazzo";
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
  /** Couleur propre à un mur, qui remplace celle de la salle. */
  wallColors: Partial<Record<WallId, string>>;
  floor: FloorId;
  lighting: LightingId;
  /** Cadre donné aux œuvres que l'on accroche. */
  frame: FrameId;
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
export const frameNames: Record<FrameId, string> = { noir: "Noir", blanc: "Blanc", bois: "Chêne", noyer: "Noyer", or: "Doré", baroque: "Doré large", argent: "Argenté", caisse: "Caisse américaine", passe: "Passe-partout", aucun: "Sans cadre" };
export const frameColors: Record<FrameId, string> = { noir: "#1b1b1c", blanc: "#eeece6", bois: "#8d6640", noyer: "#4b3022", or: "#b18a45", baroque: "#a87e37", argent: "#a9a8a4", caisse: "#1b1b1c", passe: "#1b1b1c", aucun: "#d9d5cc" };
export const floorNames: Record<FloorId, string> = { parquet: "Parquet clair", "parquet-fonce": "Parquet foncé", chevrons: "Chevrons clairs", "chevrons-fonces": "Chevrons foncés", beton: "Béton poli", "beton-noir": "Béton anthracite", marbre: "Marbre clair", terrazzo: "Terrazzo" };
export const floorTones: Record<FloorId, string> = { "parquet": "#ab8560", "parquet-fonce": "#533621", "chevrons": "#9d7751", "chevrons-fonces": "#53351f", "beton": "#9d9b97", "beton-noir": "#444545", "marbre": "#cbc5bb", "terrazzo": "#b8b4ae" };
export const lightingNames: Record<LightingId, string> = { jour: "Lumière du jour", soir: "Nocturne (spots)" };
export const wallColors = ["#eeedea", "#d9d6cc", "#c3cbc9", "#6d8078", "#4f6b62", "#4a6076", "#274058", "#7d3f38", "#a4553d", "#c2a15c", "#5b4a63", "#2a2b2e"];

export const limits = { width: [6, 24], depth: [6, 30], height: [3.2, 7] } as const;

export function imageUrl(image: string, size: "full" | "small" = "full") {
  if (image.startsWith("demo:")) return `/musee/demo/${image.slice(5)}${size === "small" ? "-s" : ""}.webp`;
  return `/api/musee/images/${image}${size === "small" ? "?taille=petite" : ""}`;
}

const cm = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
export const dimensions = (w: Pick<Work, "widthCm" | "heightCm">) => `${cm(w.heightCm)} × ${cm(w.widthCm)} cm`;
