// Apparence des sites d'artistes : cinq réglages, et des thèmes qui les combinent.
// Ajouter un thème = ajouter une ligne à THEMES.

export const LAYOUTS = {
  accrochage: { label: "Accrochage", hint: "En ligne, à hauteur d'œil" },
  mosaique: { label: "Mosaïque", hint: "Colonnes de hauteurs libres" },
  cartel: { label: "Une par une", hint: "Grand format, cartel à côté" },
  affiche: { label: "Affiche", hint: "La première œuvre en très grand" },
  grille: { label: "Grille", hint: "Des cases égales, bien rangées" },
  planche: { label: "Planche-contact", hint: "Beaucoup d'images à la fois" },
  index: { label: "Liste", hint: "Un inventaire, ligne par ligne" },
} as const;

export const PALETTES = {
  blanc: { label: "Blanc", bg: "#ffffff", ink: "#191616" },
  perle: { label: "Gris perle", bg: "#e4e5e3", ink: "#1a1d1c" },
  ivoire: { label: "Ivoire", bg: "#f5efdc", ink: "#2a2113" },
  platre: { label: "Plâtre rose", bg: "#f2c9c0", ink: "#2c0f16" },
  lilas: { label: "Lilas", bg: "#cdbff0", ink: "#1d1138" },
  ciel: { label: "Ciel", bg: "#b9daec", ink: "#0c2433" },
  tilleul: { label: "Tilleul", bg: "#d9e0b4", ink: "#1d2610" },
  ocre: { label: "Ocre", bg: "#e6b045", ink: "#241803" },
  brique: { label: "Brique", bg: "#95301e", ink: "#fff4ec" },
  bordeaux: { label: "Bordeaux", bg: "#4b1022", ink: "#fbe9e4" },
  sapin: { label: "Sapin", bg: "#143d34", ink: "#eef5e8" },
  outremer: { label: "Outremer", bg: "#1f2c8f", ink: "#f1f2ff" },
  nuit: { label: "Nuit", bg: "#10142e", ink: "#eceefb" },
  graphite: { label: "Graphite", bg: "#212225", ink: "#f0efec" },
  noir: { label: "Noir", bg: "#000000", ink: "#f4f4f4" },
} as const;

export const FONTS = {
  grotesque: { label: "Sobre" },
  garamond: { label: "Classique" },
  bodoni: { label: "Élégante" },
  syne: { label: "Affirmée" },
  anton: { label: "Affiche" },
  mono: { label: "Machine" },
  caveat: { label: "Manuscrite" },
} as const;

export const CADRES = {
  aucun: { label: "Aucun" },
  ombre: { label: "Ombre" },
  passe: { label: "Passe-partout" },
  noir: { label: "Baguette noire" },
  dore: { label: "Baguette dorée" },
} as const;

export const ENTETES = {
  ligne: { label: "Sur une ligne" },
  centre: { label: "Centré" },
  grand: { label: "Nom en très grand" },
} as const;

export type Look = {
  layout: keyof typeof LAYOUTS;
  palette: keyof typeof PALETTES;
  font: keyof typeof FONTS;
  cadre: keyof typeof CADRES;
  entete: keyof typeof ENTETES;
};

const t = (label: string, layout: Look["layout"], palette: Look["palette"], font: Look["font"], cadre: Look["cadre"], entete: Look["entete"]) => ({ label, look: { layout, palette, font, cadre, entete } });

export const THEMES = [
  t("Cimaise", "accrochage", "platre", "syne", "ombre", "ligne"),
  t("Cube blanc", "cartel", "blanc", "grotesque", "aucun", "ligne"),
  t("Salon", "mosaique", "bordeaux", "garamond", "dore", "centre"),
  t("Planche-contact", "planche", "noir", "mono", "aucun", "ligne"),
  t("Placard", "affiche", "brique", "anton", "aucun", "grand"),
  t("Cabinet d'estampes", "grille", "ivoire", "garamond", "passe", "centre"),
  t("Nocturne", "accrochage", "nuit", "bodoni", "aucun", "centre"),
  t("Inventaire", "index", "perle", "grotesque", "aucun", "ligne"),
  t("Verrière", "mosaique", "ciel", "grotesque", "ombre", "ligne"),
  t("Carnet", "cartel", "tilleul", "caveat", "passe", "ligne"),
  t("Couture", "affiche", "blanc", "bodoni", "aucun", "centre"),
  t("Grand bleu", "accrochage", "outremer", "syne", "passe", "ligne"),
  t("Orangerie", "grille", "sapin", "bodoni", "dore", "ligne"),
  t("Fanzine", "mosaique", "lilas", "anton", "noir", "grand"),
  t("Registre", "index", "graphite", "mono", "aucun", "grand"),
  t("Plein soleil", "planche", "ocre", "syne", "ombre", "grand"),
  t("Revue", "cartel", "ivoire", "bodoni", "noir", "grand"),
  t("Brume", "grille", "perle", "mono", "ombre", "centre"),
  t("Cour d'école", "planche", "ciel", "caveat", "passe", "centre"),
  t("Velours", "cartel", "nuit", "garamond", "dore", "ligne"),
];

export const sameLook = (a: Look, b: Look) => a.layout === b.layout && a.palette === b.palette && a.font === b.font && a.cadre === b.cadre && a.entete === b.entete;
