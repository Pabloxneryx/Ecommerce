// Contenu de démonstration : œuvres du domaine public, images en accès libre (CC0) du Metropolitan Museum of Art.
// Sculptures : modèles 3D libres de droits (CC0) de Poly Haven.
import { autoHang, doorsOf, newRoom, placeStatues } from "./layout";
import type { Artist, Exhibition, FinishId, FrameId, MuseumSettings, Room, Work } from "./types";

export const demoSettings: MuseumSettings = {
  name: "Musée virtuel",
  intro: "Des expositions à parcourir salle par salle, à hauteur de regard. Les œuvres sont accrochées à leur taille réelle.",
};

const artist = (slug: string, name: string, dates: string, country: string, bio: string): Artist => ({ id: slug, slug, name, dates, country, bio });

export const demoArtists: Artist[] = [
  artist("vincent-van-gogh", "Vincent van Gogh", "1853–1890", "Pays-Bas", "Il ne peint que pendant une dizaine d'années. Après les bruns de ses débuts aux Pays-Bas, Paris lui fait découvrir la couleur des impressionnistes en 1886. Il part pour Arles en 1888, puis entre en mai 1889 à l'asile de Saint-Rémy-de-Provence, où il continue de peindre presque chaque jour."),
  artist("katsushika-hokusai", "Katsushika Hokusai", "1760–1849", "Japon", "Maître de l'estampe japonaise, il a plus de soixante-dix ans lorsqu'il publie les Trente-six vues du mont Fuji."),
  artist("winslow-homer", "Winslow Homer", "1836–1910", "États-Unis", "D'abord illustrateur, il s'installe à Prouts Neck, sur la côte du Maine, et fait de l'océan le grand sujet de sa maturité."),
  artist("jmw-turner", "J. M. W. Turner", "1775–1851", "Royaume-Uni", "Peintre et aquarelliste, il pousse le paysage jusqu'au point où la lumière dissout les formes."),
  artist("edouard-manet", "Édouard Manet", "1832–1883", "France", "Entre la peinture des maîtres espagnols et la vie parisienne de son temps, il ouvre la voie aux impressionnistes."),
  artist("george-caleb-bingham", "George Caleb Bingham", "1811–1879", "États-Unis", "Il a grandi au bord du Missouri et peint les bateliers et les trappeurs du fleuve."),
  artist("albert-bierstadt", "Albert Bierstadt", "1830–1902", "États-Unis", "Né en Allemagne, il accompagne une expédition vers l'Ouest américain en 1859 et en tire d'immenses paysages d'atelier."),
  artist("frederic-edwin-church", "Frederic Edwin Church", "1826–1900", "États-Unis", "Élève de Thomas Cole, il voyage en Amérique du Sud sur les traces du naturaliste Alexander von Humboldt."),
];

const work = (id: number, artistSlug: string, title: string, year: string, heightCm: number, widthCm: number, description: string, technique = "Huile sur toile"): Work => ({
  id: String(id), kind: "tableau", depthCm: 0, model: null, finish: "origine", artistId: artistSlug, artistName: demoArtists.find((a) => a.slug === artistSlug)!.name, title, year, technique, widthCm, heightCm, description,
  credit: "The Metropolitan Museum of Art, New York (CC0)", image: `demo:${id}`,
});

const sculpture = (id: string, title: string, technique: string, heightCm: number, widthCm: number, depthCm: number, finish: FinishId, description: string): Work => ({
  id, kind: "sculpture", depthCm, model: `demo:${id}`, finish, artistId: null, artistName: null, title, year: "", technique, widthCm, heightCm, description, credit: "Modèle 3D : Poly Haven (CC0)", image: `demo:${id}`,
});

const vg = "vincent-van-gogh";
export const demoWorks: Work[] = [
  work(436532, vg, "Autoportrait au chapeau de paille", "1887", 40.6, 31.8, "Faute de pouvoir payer des modèles, il se prend lui-même pour sujet. Les touches rayonnent autour du visage. Au revers de la toile se trouve une peinture plus ancienne, une éplucheuse de pommes de terre."),
  work(436524, vg, "Tournesols", "1887", 43.2, 61, "Peintes à Paris, ces fleurs coupées et posées à plat précèdent d'un an les célèbres bouquets d'Arles."),
  work(436527, vg, "Le Verger en fleurs", "1888", 72.4, 53.3, "Au printemps 1888, peu après son arrivée à Arles, il peint en série les arbres fruitiers en fleurs."),
  work(436533, vg, "Souliers", "1888", 45.7, 55.2, "Une paire de chaussures usées sur un carrelage rouge. L'objet le plus ordinaire est traité comme un portrait."),
  work(436530, vg, "Lauriers-roses", "1888", 60.3, 73.7, "À côté du pot de majolique, un exemplaire de La Joie de vivre, le roman d'Émile Zola."),
  work(437984, vg, "La Berceuse", "1889", 92.7, 73.7, "Augustine Roulin, l'épouse du facteur d'Arles, tient la corde qui balance un berceau resté hors du cadre."),
  work(436535, vg, "Champ de blé avec cyprès", "1889", 73.2, 93.4, "Peint à Saint-Rémy à l'été 1889. Le blé, les nuages et les collines sont emportés par un même mouvement."),
  work(437980, vg, "Les Cyprès", "1889", 93.4, 74, "Il s'étonnait que personne n'ait encore peint les cyprès comme il les voyait. La matière est si épaisse que l'arbre sort presque de la toile."),
  work(437998, vg, "Oliviers", "1889", 72.7, 92.1, "Les oliveraies entouraient l'asile de Saint-Rémy. Il les peint à différentes heures et par différents temps."),
  work(436536, vg, "Femmes cueillant des olives", "1889", 72.7, 91.4, "L'une des versions d'un même motif, dans des tons roses et verts très adoucis."),
  work(436526, vg, "Premiers pas, d'après Millet", "1890", 72.4, 91.1, "Il transpose en couleur une composition de Jean-François Millet, à partir d'une photographie en noir et blanc."),
  work(436528, vg, "Iris", "1890", 73.7, 92.1, "Un bouquet peint juste avant son départ de Saint-Rémy. Le fond, rose à l'origine, a pâli avec le temps."),
  work(436534, vg, "Roses", "1890", 93, 74, "Le pendant vertical des Iris. Ces roses presque blanches étaient roses : le pigment rouge s'est effacé."),
  work(45434, "katsushika-hokusai", "Sous la vague au large de Kanagawa", "vers 1830–1832", 25.7, 37.9, "La Grande Vague, de la série des Trente-six vues du mont Fuji. À taille réelle, elle surprend : l'estampe est à peine plus grande qu'une feuille A4.", "Estampe, encre et couleurs sur papier"),
  work(11130, "winslow-homer", "Vent du nord-est", "1895, repris vers 1901", 87.6, 127, "Homer retire du tableau les personnages qu'il y avait placés. Il ne reste que la vague et le rocher."),
  work(437854, "jmw-turner", "Baleiniers", "vers 1845", 91.8, 122.6, "La masse sombre à gauche est une baleine blessée. Tout le reste est écume, brume et lumière."),
  work(11122, "winslow-homer", "Le Gulf Stream", "1899, repris vers 1906", 71.4, 124.8, "Un homme seul sur un bateau démâté, des requins, une trombe à l'horizon. Homer s'agaçait qu'on lui demande d'expliquer la scène."),
  work(437853, "jmw-turner", "Venise, vue du porche de la Salute", "vers 1835", 91.4, 122.2, "Turner combine plusieurs points de vue du Grand Canal. La ville semble flotter sur son propre reflet."),
  work(436947, "edouard-manet", "En bateau", "1874", 97.2, 130.2, "L'eau occupe tout le fond, sans horizon, et le cadrage coupe la barque comme dans une estampe japonaise."),
  work(10159, "george-caleb-bingham", "Marchands de fourrures descendant le Missouri", "1845", 73.7, 92.7, "Une pirogue glisse dans la brume du matin. L'animal attaché à la proue intrigue depuis toujours les visiteurs."),
  work(10154, "albert-bierstadt", "Les montagnes Rocheuses, pic Lander", "1863", 186.7, 306.7, "Plus de trois mètres de large. Au premier plan, un campement shoshone au bord d'un lac.", "Huile sur toile"),
  work(10481, "frederic-edwin-church", "Le Cœur des Andes", "1859", 168, 302.9, "Exposé seul à New York en 1859, le tableau attira des milliers de visiteurs. On leur conseillait d'apporter des jumelles."),
  sculpture("buste", "Buste à l'antique", "Marbre", 52, 27.4, 30.3, "origine", "Le visage se tourne sur le côté : faites-en le tour pour croiser son regard."),
  sculpture("cheval", "Cheval cabré", "Bronze", 160, 118.6, 78.4, "bronze", "Tout le poids repose sur les postérieurs et la queue, qui touche le sol et stabilise l'ensemble."),
  sculpture("taureau", "Tête de taureau", "Marbre blanc", 60, 42.5, 38.9, "marbre", "Les cornes prolongent la courbe du front. De profil, elles disparaissent presque."),
];

const byId = (ids: (number | string)[]) => ids.map((id) => demoWorks.find((w) => w.id === String(id))!);

function rooms(prefix: string, specs: (Partial<Room> & { name: string; text: string; ids: number[]; statues?: string[]; frame: FrameId })[]): Room[] {
  return specs.map(({ ids, statues = [], frame, ...spec }, i) => {
    const works = byId(ids);
    const { room } = autoHang({ ...newRoom(`${prefix}-${i + 1}`, spec.name), ...spec, frame }, works, doorsOf(i, specs.length), Object.fromEntries(works.map((w) => [w.id, frame])));
    return placeStatues(room, byId(statues), doorsOf(i, specs.length)).room;
  });
}

const expo = (e: Omit<Exhibition, "id" | "published" | "works">): Exhibition => ({
  ...e, id: e.slug, published: true,
  works: Object.fromEntries(e.rooms.flatMap((r) => [...r.placements, ...r.sculptures]).map((p) => [p.workId, demoWorks.find((w) => w.id === p.workId)!])),
});

export const demoExhibitions: Exhibition[] = [
  expo({
    slug: "van-gogh-trois-annees", kind: "artiste", artistId: vg, title: "Van Gogh, trois années", subtitle: "Paris, Arles, Saint-Rémy, 1887–1890",
    intro: "Treize toiles peintes en trois ans et demi. On entre dans la couleur à Paris, on la suit sous le soleil d'Arles, puis dans les champs et les oliveraies autour de l'asile de Saint-Rémy. La dernière salle réunit deux bouquets peints au moment du départ.",
    rooms: rooms("vg", [
      { name: "Paris et Arles", text: "En 1886, Van Gogh rejoint son frère Theo à Paris. Sa palette s'éclaircit. Deux ans plus tard, il descend à Arles chercher la lumière du Midi.", ids: [436532, 436524, 436527, 436533, 436530, 437984], width: 9, depth: 9, height: 4.8, environment: "verriere", wallColor: "#d9d6cc", frame: "bois" },
      { name: "Saint-Rémy", text: "De mai 1889 à mai 1890, il vit à l'asile de Saint-Paul-de-Mausole. Les cyprès et les oliviers deviennent ses modèles.", ids: [436535, 437980, 437998, 436536, 436526], width: 10, depth: 10, height: 4.6, environment: "salon", floor: "chevrons", wallColor: "#4f6b62", frame: "or" },
      { name: "Le dernier printemps", text: "En mai 1890, à la veille de quitter Saint-Rémy, il peint quatre grands bouquets. En voici deux.", ids: [436528, 436534], width: 8, depth: 8, height: 4.2, environment: "galerie", floor: "beton", wallColor: "#e6e4de", lighting: "soir", frame: "or", panelWall: "W" },
    ]),
  }),
  expo({
    slug: "face-a-l-eau", kind: "selection", artistId: null, title: "Face à l'eau", subtitle: "De la vague de Hokusai aux lacs des Rocheuses",
    intro: "Neuf façons de regarder l'eau : elle menace, elle porte, elle reflète. La première salle affronte la haute mer. La seconde rejoint les rives, jusqu'à deux paysages de trois mètres de large.",
    rooms: rooms("eau", [
      { name: "La haute mer", text: "Hokusai, Homer et Turner peignent la mer comme une force. Les hommes y sont minuscules, ou déjà partis.", ids: [45434, 11130, 437854, 11122], width: 10, depth: 10, height: 4.8, environment: "beton", wallColor: "#b0aea9", floor: "terrazzo", frame: "noir" },
      { name: "Les rives", text: "Lagune, fleuve, lac de montagne : ici l'eau est calme et sert de miroir.", ids: [437853, 436947, 10481, 10154, 10159], width: 12, depth: 12, height: 5.2, environment: "atelier", wallColor: "#8a6655", floor: "beton", frame: "or" },
    ]),
  }),
  expo({
    slug: "tourner-autour", kind: "selection", artistId: null, title: "Tourner autour", subtitle: "Trois sculptures à découvrir sous tous les angles",
    intro: "Une sculpture ne se regarde pas d'un seul endroit. Trois pièces sont posées sous une verrière, avec assez d'espace pour marcher autour et voir la lumière changer sur les volumes.",
    rooms: rooms("tour", [
      { name: "L'orangerie", text: "Un buste, un cheval et une tête de taureau. Ouvrez une fiche, puis choisissez « Tourner autour ».", ids: [], statues: ["cheval", "buste", "taureau"], width: 10, depth: 14, height: 5, environment: "orangerie", floor: "dalles", wallMaterial: "chaux", wallColor: "#e6e4de", frame: "aucun" },
    ]),
  }),
];

