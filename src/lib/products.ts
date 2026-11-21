export type ArtKind =
  | "mask"
  | "pillow"
  | "mist"
  | "blanket"
  | "diffuser"
  | "lamp"
  | "tea"
  | "candle"
  | "earplugs"
  | "set";

export type Category = "sommeil" | "aromatherapie" | "lumiere" | "infusions" | "coffrets";

export const categories: { slug: Category; label: string; intro: string }[] = [
  { slug: "sommeil", label: "Linge & sommeil", intro: "Soie de mûrier, poids apaisant, silence." },
  { slug: "aromatherapie", label: "Aromathérapie", intro: "Brumes et diffusions pour ralentir." },
  { slug: "lumiere", label: "Lumière", intro: "Se réveiller avec le jour, même en hiver." },
  { slug: "infusions", label: "Infusions", intro: "Plantes bio pour la dernière heure." },
  { slug: "coffrets", label: "Coffrets", intro: "Les rituels complets, à offrir ou à s'offrir." },
];

export type Product = {
  slug: string;
  name: string;
  short: string;
  category: Category;
  price: number; // centimes TTC
  badge?: string;
  art: { kind: ArtKind; from: string; to: string; accent: string };
  benefits: string[];
  description: string[];
  details: [string, string][];
  ritual?: string[];
  faq?: [string, string][];
  pairsWith: string[];
  bundleOf?: string[];
  keywords: string[];
};

export const products: Product[] = [
  {
    slug: "masque-soie-murier",
    name: "Masque en soie de mûrier",
    short: "Obscurité totale, zéro pression sur les yeux.",
    category: "sommeil",
    price: 3900,
    badge: "Best-seller",
    art: { kind: "mask", from: "#1f2547", to: "#3b3f6e", accent: "#e9d8b7" },
    benefits: [
      "Bloque 100 % de la lumière grâce à sa forme galbée",
      "Soie de mûrier 22 momme, douce pour la peau et les cils",
      "Élastique ajustable qui ne tire pas les cheveux",
    ],
    description: [
      "La lumière est le premier signal qui dit à votre cerveau de rester éveillé. Notre masque la coupe complètement, sans appuyer sur vos paupières, pour que vous puissiez cligner des yeux librement.",
      "Sa soie de mûrier de grade 6A régule naturellement la température et limite les frottements : pas de marques au réveil, ni de cils écrasés.",
    ],
    details: [
      ["Matière", "100 % soie de mûrier 22 momme, grade 6A"],
      ["Rembourrage", "Mousse à mémoire de forme respirante"],
      ["Taille", "Unique, sangle réglable 50–66 cm"],
      ["Entretien", "Lavage à la main à l'eau froide"],
      ["Livré avec", "Pochette de voyage en coton bio"],
    ],
    ritual: ["Rangez votre téléphone 30 minutes avant de dormir.", "Vaporisez la brume d'oreiller.", "Posez le masque, respirez 4-7-8."],
    faq: [
      ["Est-ce que le masque appuie sur les yeux ?", "Non. Les coques galbées laissent environ 1 cm d'espace devant chaque œil."],
      ["Peut-on dormir sur le côté ?", "Oui, il est fin sur les tempes et reste en place toute la nuit."],
    ],
    pairsWith: ["brume-oreiller-lavande", "bouchons-oreilles-silicone", "taie-soie-murier"],
    keywords: ["masque de sommeil soie", "masque de nuit", "masque yeux sommeil"],
  },
  {
    slug: "taie-soie-murier",
    name: "Taie d'oreiller en soie",
    short: "Cheveux préservés, peau reposée au réveil.",
    category: "sommeil",
    price: 5900,
    art: { kind: "pillow", from: "#e8ddd0", to: "#cbb8a3", accent: "#2b2f55" },
    benefits: [
      "Réduit les frisottis et la casse des cheveux",
      "Limite les plis de sommeil sur le visage",
      "Fraîche en été, douce en hiver",
    ],
    description: [
      "Le coton absorbe l'humidité de votre peau et accroche les cheveux. La soie glisse : vos soins restent sur votre visage et vos cheveux ne s'emmêlent plus.",
      "Fermeture invisible à glissière, coutures doubles, teinture certifiée OEKO-TEX®.",
    ],
    details: [
      ["Matière", "100 % soie de mûrier 22 momme, OEKO-TEX® Standard 100"],
      ["Dimensions", "50 × 70 cm ou 65 × 65 cm (précisez en commentaire)"],
      ["Fermeture", "Glissière invisible"],
      ["Entretien", "Machine 30 °C, programme délicat, en filet"],
    ],
    pairsWith: ["masque-soie-murier", "brume-oreiller-lavande"],
    keywords: ["taie oreiller soie", "taie soie cheveux"],
  },
  {
    slug: "brume-oreiller-lavande",
    name: "Brume d'oreiller Lavande & Camomille",
    short: "Trois pulvérisations, le signal du coucher.",
    category: "aromatherapie",
    price: 2400,
    badge: "Nouveau",
    art: { kind: "mist", from: "#b9b2d8", to: "#8a82b8", accent: "#f6efe4" },
    benefits: [
      "Huiles essentielles bio de lavande fine et camomille romaine",
      "Sans alcool, ne tache pas le linge",
      "Environ 300 pulvérisations par flacon",
    ],
    description: [
      "Associer une odeur au coucher aide le corps à reconnaître le moment de ralentir. Notre brume combine la lavande fine de Provence et la camomille romaine, deux plantes traditionnellement utilisées pour la détente.",
      "Formulée et conditionnée en France, dans un flacon en verre ambré recyclable.",
    ],
    details: [
      ["Contenance", "100 ml"],
      ["Composition", "Eau florale de lavande*, huile essentielle de lavande fine*, camomille romaine*, polysorbate végétal. *Issus de l'agriculture biologique"],
      ["Précautions", "Déconseillé aux femmes enceintes et enfants de moins de 6 ans. Ne pas vaporiser sur la peau."],
      ["Origine", "Fabriqué en France"],
    ],
    pairsWith: ["masque-soie-murier", "infusion-nuit-calme", "diffuseur-ceramique"],
    keywords: ["brume oreiller", "spray oreiller lavande", "spray sommeil"],
  },
  {
    slug: "couverture-lestee",
    name: "Couverture lestée 7 kg",
    short: "Un poids enveloppant qui aide à lâcher prise.",
    category: "sommeil",
    price: 14900,
    art: { kind: "blanket", from: "#4a5677", to: "#2a3150", accent: "#d8c3a5" },
    benefits: [
      "Pression douce et uniforme grâce aux micro-billes de verre",
      "Housse amovible et lavable en machine",
      "Coutures en carrés de 10 cm : le poids ne glisse pas",
    ],
    description: [
      "La stimulation par pression profonde procure une sensation d'enveloppement que beaucoup trouvent apaisante. Choisissez un poids proche de 10 % de votre poids corporel : la version 7 kg convient de 60 à 80 kg environ.",
      "Intérieur en coton respirant, housse en minky réversible : douce d'un côté, fraîche de l'autre.",
    ],
    details: [
      ["Poids", "7 kg (pour une personne de 60 à 80 kg)"],
      ["Dimensions", "150 × 200 cm"],
      ["Garnissage", "Micro-billes de verre, sans odeur ni bruit"],
      ["Housse", "Réversible minky / coton, lavable à 40 °C"],
    ],
    faq: [
      ["Va-t-elle me tenir trop chaud ?", "La face coton de la housse est respirante. Si vous avez très chaud la nuit, utilisez-la sans couette par-dessus."],
      ["Convient-elle aux enfants ?", "Non, cette version est réservée aux adultes. Ne jamais utiliser pour un enfant de moins de 3 ans."],
    ],
    pairsWith: ["masque-soie-murier", "bouchons-oreilles-silicone"],
    keywords: ["couverture lestée", "couverture pondérée", "weighted blanket"],
  },
  {
    slug: "diffuseur-ceramique",
    name: "Diffuseur céramique ultrasonique",
    short: "Une diffusion silencieuse et une lueur ambrée.",
    category: "aromatherapie",
    price: 6900,
    art: { kind: "diffuser", from: "#efe6da", to: "#d9c9b4", accent: "#3c4170" },
    benefits: [
      "Fonctionnement silencieux (moins de 25 dB)",
      "Arrêt automatique après 1 h, 2 h ou à réservoir vide",
      "Veilleuse ambrée à intensité réglable, sans lumière bleue",
    ],
    description: [
      "Une coque en céramique émaillée tournée à la main, une diffusion à froid qui préserve les huiles essentielles et une lumière ambrée qui ne perturbe pas l'endormissement.",
      "Ajoutez 5 gouttes d'huile essentielle à l'eau du réservoir, choisissez la minuterie et laissez-vous porter.",
    ],
    details: [
      ["Réservoir", "120 ml, jusqu'à 6 h de diffusion"],
      ["Alimentation", "USB-C, adaptateur inclus"],
      ["Matière", "Céramique émaillée, base en bois de hêtre"],
      ["Garantie", "2 ans"],
    ],
    pairsWith: ["brume-oreiller-lavande", "bougie-massage-soja"],
    keywords: ["diffuseur huiles essentielles", "diffuseur céramique"],
  },
  {
    slug: "lampe-reveil-lumiere",
    name: "Lampe réveil lumière naturelle",
    short: "Un lever de soleil de 30 minutes, chaque matin.",
    category: "lumiere",
    price: 8900,
    art: { kind: "lamp", from: "#f4c98b", to: "#e08e6d", accent: "#2b2f55" },
    benefits: [
      "Simulation d'aube progressive de 10 à 40 minutes",
      "Mode crépuscule pour s'endormir en douceur",
      "Sons naturels et radio FM, sans écran lumineux agressif",
    ],
    description: [
      "Être réveillé en pleine phase de sommeil profond par une alarme stridente est désagréable. La lumière qui augmente progressivement accompagne un réveil plus naturel, particulièrement en hiver.",
      "Le soir, le mode crépuscule diminue lentement la lumière pour accompagner l'endormissement.",
    ],
    details: [
      ["Luminosité", "Jusqu'à 300 lux, 20 niveaux"],
      ["Alarmes", "2 alarmes, répétition 9 min"],
      ["Sons", "7 sons naturels + radio FM"],
      ["Garantie", "2 ans"],
    ],
    pairsWith: ["masque-soie-murier", "infusion-nuit-calme"],
    keywords: ["lampe réveil", "simulateur d'aube", "réveil lumineux"],
  },
  {
    slug: "infusion-nuit-calme",
    name: "Infusion Nuit Calme bio",
    short: "Tilleul, verveine, mélisse : la dernière tasse.",
    category: "infusions",
    price: 1400,
    art: { kind: "tea", from: "#c9d3b8", to: "#9fae8a", accent: "#2b2f55" },
    benefits: [
      "Plantes 100 % issues de l'agriculture biologique",
      "Sans théine, sans arôme ajouté",
      "Sachets pyramides biodégradables",
    ],
    description: [
      "Un assemblage doux de tilleul, verveine odorante, mélisse et fleur d'oranger, à boire une heure avant le coucher. Notes florales et légèrement citronnées.",
    ],
    details: [
      ["Contenu", "20 sachets pyramides"],
      ["Ingrédients", "Tilleul*, verveine*, mélisse*, fleur d'oranger*. *Bio"],
      ["Préparation", "5 minutes dans une eau à 90 °C"],
      ["Certification", "Agriculture biologique (FR-BIO-01)"],
    ],
    pairsWith: ["brume-oreiller-lavande", "masque-soie-murier"],
    keywords: ["infusion sommeil", "tisane nuit bio"],
  },
  {
    slug: "bougie-massage-soja",
    name: "Bougie de massage cire de soja",
    short: "Fond en huile tiède pour un massage du soir.",
    category: "aromatherapie",
    price: 2900,
    art: { kind: "candle", from: "#f1e3cf", to: "#dcc4a3", accent: "#7a5a3a" },
    benefits: [
      "Cire de soja et beurre de karité, fond à basse température",
      "Notes de santal, lavande et vanille",
      "Environ 35 heures de combustion",
    ],
    description: [
      "Allumez-la 15 minutes, soufflez, puis versez quelques gouttes d'huile tiède au creux de la main : idéale pour un auto-massage des épaules ou des pieds avant de dormir.",
    ],
    details: [
      ["Poids", "180 g"],
      ["Composition", "Cire de soja, beurre de karité, huile d'amande douce, parfum"],
      ["Mèche", "Coton sans plomb"],
      ["Origine", "Coulée à la main en France"],
    ],
    pairsWith: ["diffuseur-ceramique", "brume-oreiller-lavande"],
    keywords: ["bougie de massage", "bougie soja"],
  },
  {
    slug: "bouchons-oreilles-silicone",
    name: "Bouchons d'oreilles en silicone",
    short: "Le silence, même sur le côté.",
    category: "sommeil",
    price: 1900,
    art: { kind: "earplugs", from: "#d7dde8", to: "#aeb8cc", accent: "#2b2f55" },
    benefits: [
      "Réduction du bruit jusqu'à 27 dB (SNR)",
      "Silicone médical ultra-souple, confortable sur le côté",
      "Réutilisables, 3 tailles d'embouts incluses",
    ],
    description: [
      "Ronflements, voisins, circulation : nos bouchons en silicone souple épousent le conduit auditif sans dépasser de l'oreille, pour dormir sur le côté sans gêne.",
    ],
    details: [
      ["Atténuation", "SNR 27 dB"],
      ["Matière", "Silicone de grade médical, sans latex"],
      ["Contenu", "1 paire + embouts S/M/L + étui aimanté"],
      ["Durée de vie", "Environ 6 mois en usage quotidien"],
    ],
    pairsWith: ["masque-soie-murier", "couverture-lestee"],
    keywords: ["bouchons d'oreilles sommeil", "bouchons silicone"],
  },
  {
    slug: "coffret-rituel-nuit",
    name: "Coffret Rituel Nuit",
    short: "Masque, brume et infusion : le rituel complet.",
    category: "coffrets",
    price: 6500,
    badge: "Idée cadeau",
    art: { kind: "set", from: "#2b2f55", to: "#4b4f80", accent: "#e9d8b7" },
    benefits: [
      "Les trois essentiels Nocéa réunis dans un coffret cadeau",
      "Carte rituel illustrée et message personnalisé offert",
      "Prêt à offrir, sans prix à l'intérieur",
    ],
    description: [
      "Tout ce qu'il faut pour installer une routine du soir : l'infusion pour ralentir, la brume pour signaler le coucher, le masque pour plonger dans le noir.",
      "Présenté dans un coffret rigide en carton recyclé, fermé d'un ruban.",
    ],
    details: [
      ["Contenu", "Masque en soie de mûrier, brume d'oreiller 100 ml, infusion Nuit Calme (20 sachets)"],
      ["Emballage", "Coffret rigide recyclé + ruban"],
      ["Message", "Ajoutez votre message au moment de la commande"],
    ],
    pairsWith: ["couverture-lestee", "diffuseur-ceramique"],
    bundleOf: ["masque-soie-murier", "brume-oreiller-lavande", "infusion-nuit-calme"],
    keywords: ["coffret sommeil", "cadeau bien-être", "coffret cadeau détente"],
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function getProducts(slugs: string[]) {
  return slugs.map(getProduct).filter((p): p is Product => Boolean(p));
}

/** Somme des produits séparés pour un coffret (économie réelle, pas un faux prix barré). */
export function bundleValue(p: Product) {
  if (!p.bundleOf) return null;
  return getProducts(p.bundleOf).reduce((s, x) => s + x.price, 0);
}
