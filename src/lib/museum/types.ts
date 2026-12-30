import type { EnvironmentId } from "./environments";

export type WallId = "N" | "E" | "S" | "W";
export type FrameId = "noir" | "blanc" | "bois" | "noyer" | "or" | "baroque" | "argent" | "caisse" | "passe" | "aucun";
export type FloorId = "parquet" | "parquet-fonce" | "parquet-gris" | "chevrons" | "chevrons-fonces" | "beton" | "beton-noir" | "resine" | "marbre" | "damier" | "terrazzo" | "terrazzo-noir" | "dalles" | "ardoise" | "tomettes" | "moquette" | "moquette-rouge";
export type WallMaterialId = "platre" | "chaux" | "velours" | "brique-peinte" | "brique" | "beton-mur" | "pierre" | "moellons" | "marbre" | "ardoise" | "cedre" | "noyer" | "corten";
export type LightingId = "jour" | "soir";

export type Artist = { id: string; slug: string; name: string; dates: string; country: string; bio: string };

export type WorkKind = "tableau" | "sculpture";
/** Matière donnée à une sculpture. « origine » garde les couleurs du fichier. */
export type FinishId = "origine" | "marbre" | "platre" | "pierre" | "terre-cuite" | "bronze" | "laiton" | "fonte" | "bois";
export type BaseId = "blanc" | "noir" | "pierre" | "bois" | "colonne" | "estrade" | "aucun";

export type Work = {
  id: string;
  kind: WorkKind;
  artistId: string | null;
  artistName: string | null;
  title: string;
  year: string;
  technique: string;
  widthCm: number;
  heightCm: number;
  /** Sculptures seulement : profondeur, modèle 3D et matière. */
  depthCm: number;
  model: string | null;
  finish: FinishId;
  description: string;
  credit: string;
  /** « demo:<nom> » pour une image livrée avec le site, sinon l'identifiant d'une image téléversée. Pour une sculpture : sa vue de face. */
  image: string;
};

/** x : centre de l'œuvre, en mètres depuis la gauche du mur vu de l'intérieur. y : centre, depuis le sol. */
export type Placement = { workId: string; wall: WallId; x: number; y: number; frame: FrameId };

/** Sculpture posée au sol. x et z : mètres depuis le centre de la salle (z négatif vers le mur du fond). turn : en degrés, 0 = face à l'entrée. */
export type Statue = { workId: string; x: number; z: number; turn: number; base: BaseId; baseHeight: number };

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
  /** Matière des murs : celle de l'environnement si null, puis les exceptions mur par mur. */
  wallMaterial: WallMaterialId | null;
  wallMaterials: Partial<Record<WallId, WallMaterialId>>;
  floor: FloorId;
  lighting: LightingId;
  /** Cadre donné aux œuvres que l'on accroche. */
  frame: FrameId;
  panelWall: WallId | null;
  panelX: number;
  placements: Placement[];
  sculptures: Statue[];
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
export const floorNames: Record<FloorId, string> = {
  parquet: "Parquet clair", "parquet-fonce": "Parquet foncé", "parquet-gris": "Parquet gris", chevrons: "Chevrons clairs", "chevrons-fonces": "Chevrons foncés",
  beton: "Béton poli", "beton-noir": "Béton anthracite", resine: "Résine blanche", marbre: "Marbre clair", damier: "Damier noir et blanc", terrazzo: "Terrazzo", "terrazzo-noir": "Terrazzo sombre",
  dalles: "Dalles de pierre", ardoise: "Ardoise", tomettes: "Tomettes", moquette: "Moquette grise", "moquette-rouge": "Moquette rouge",
};
/** Teinte moyenne, pour les vues à plat. */
export const floorTones: Record<FloorId, string> = {
  parquet: "#ab8560", "parquet-fonce": "#533621", "parquet-gris": "#8c857c", chevrons: "#9d7751", "chevrons-fonces": "#53351f", beton: "#9d9b97", "beton-noir": "#444545", resine: "#dcdbd6", marbre: "#cbc5bb",
  damier: "#8f8c86", terrazzo: "#b8b4ae", "terrazzo-noir": "#4c4b49", dalles: "#cbbea8", ardoise: "#525457", tomettes: "#a26044", moquette: "#7d7f82", "moquette-rouge": "#702a2a",
};
/** paint : la matière prend la couleur choisie. tone : teinte moyenne de celles qui ont la leur. */
export const wallMaterials: Record<WallMaterialId, { name: string; paint: boolean; tone: string }> = {
  platre: { name: "Enduit lisse", paint: true, tone: "#ecebe7" },
  chaux: { name: "Enduit à la chaux", paint: true, tone: "#e2e2e2" },
  velours: { name: "Tissu tendu", paint: true, tone: "#d6d6d6" },
  "brique-peinte": { name: "Brique peinte", paint: true, tone: "#e4e4e4" },
  brique: { name: "Brique ancienne", paint: false, tone: "#8b746a" },
  "beton-mur": { name: "Béton banché", paint: false, tone: "#b0aea9" },
  pierre: { name: "Pierre de taille", paint: false, tone: "#cbbea8" },
  moellons: { name: "Pierre ancienne", paint: false, tone: "#b2a48e" },
  marbre: { name: "Marbre", paint: false, tone: "#cbc5bb" },
  ardoise: { name: "Ardoise", paint: false, tone: "#525457" },
  cedre: { name: "Lames de cèdre", paint: false, tone: "#ac8058" },
  noyer: { name: "Panneaux de noyer", paint: false, tone: "#7a5840" },
  corten: { name: "Acier Corten", paint: false, tone: "#7a482e" },
};
export const finishNames: Record<FinishId, string> = { origine: "Couleurs du fichier", marbre: "Marbre blanc", platre: "Plâtre", pierre: "Pierre", "terre-cuite": "Terre cuite", bronze: "Bronze", laiton: "Bronze doré", fonte: "Fonte noire", bois: "Bois" };
export const finishTones: Record<FinishId, string> = { origine: "#bdb6aa", marbre: "#e8e5de", platre: "#f1efe9", pierre: "#b5a68c", "terre-cuite": "#b4664a", bronze: "#4a3a2a", laiton: "#b98f45", fonte: "#2b2c2e", bois: "#8a5f3c" };
export const baseNames: Record<BaseId, string> = { blanc: "Socle blanc", noir: "Socle noir", pierre: "Socle de pierre", bois: "Socle de chêne", colonne: "Colonne", estrade: "Estrade basse", aucun: "Sans socle" };
export const baseTones: Record<BaseId, string> = { blanc: "#eceae5", noir: "#2a2b2d", pierre: "#cbbea8", bois: "#a3764c", colonne: "#dedad0", estrade: "#d8d6d0", aucun: "transparent" };
export const lightingNames: Record<LightingId, string> = { jour: "Lumière du jour", soir: "Nocturne (spots)" };
export const wallColors = ["#eeedea", "#d9d6cc", "#c3cbc9", "#6d8078", "#4f6b62", "#4a6076", "#274058", "#7d3f38", "#a4553d", "#c2a15c", "#5b4a63", "#2a2b2e"];

export const limits = { width: [4, 40], depth: [4, 50], height: [2.8, 10], base: [0.05, 1.6] } as const;

/** Formats de salle proposés. Les dimensions exactes restent libres, dans les limites ci-dessus. */
export type SizeId = "cabinet" | "petite" | "moyenne" | "grande" | "longue" | "monumentale";
export type RoomSize = Pick<Room, "width" | "depth" | "height">;
export const roomSizes: Record<SizeId, RoomSize & { name: string; text: string }> = {
  cabinet: { name: "Cabinet", text: "Intime, pour quelques petits formats", width: 5, depth: 6, height: 3.2 },
  petite: { name: "Petite salle", text: "Cinq à huit œuvres", width: 7.5, depth: 8.5, height: 4 },
  moyenne: { name: "Salle moyenne", text: "Une dizaine d'œuvres", width: 10, depth: 12, height: 4.8 },
  longue: { name: "Longue galerie", text: "Un parcours le long de deux murs", width: 7.5, depth: 26, height: 5 },
  grande: { name: "Grande salle", text: "Grands formats et sculptures", width: 15, depth: 19, height: 6 },
  monumentale: { name: "Salle monumentale", text: "Pour les pièces hors norme", width: 24, depth: 32, height: 8.5 },
};
/** Format auquel correspondent exactement ces dimensions. */
export const sizeOf = (r: RoomSize) => (Object.keys(roomSizes) as SizeId[]).find((k) => roomSizes[k].width === r.width && roomSizes[k].depth === r.depth && roomSizes[k].height === r.height) ?? null;
export const isSize = (v: unknown): v is SizeId => typeof v === "string" && Object.hasOwn(roomSizes, v);

export function imageUrl(image: string, size: "full" | "small" = "full") {
  if (image.startsWith("demo:")) return `/musee/demo/${image.slice(5)}${size === "small" ? "-s" : ""}.webp`;
  return `/api/musee/images/${image}${size === "small" ? "?taille=petite" : ""}`;
}

const cm = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
export const dimensions = (w: Pick<Work, "widthCm" | "heightCm" | "depthCm">) => `${cm(w.heightCm)} × ${cm(w.widthCm)}${w.depthCm ? ` × ${cm(w.depthCm)}` : ""} cm`;
export const modelUrl = (model: string) => (model.startsWith("demo:") ? `/musee/modeles/${model.slice(5)}.bin` : `/api/musee/modeles/${model}`);
