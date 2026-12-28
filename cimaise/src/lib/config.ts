export const config = {
  name: "Cimaise",
  association: "L'atelier des Beaux Arts",
  // Page d'adhésion de l'association. Vide : aucun lien n'est affiché.
  joinUrl: "",
  description: "Créez votre site d'artiste : accrochez vos œuvres, choisissez la couleur du mur, recevez les demandes des collectionneurs.",
  url: (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  rootDomain: process.env.ROOT_DOMAIN || "",
  // Mentions légales : à compléter avant l'ouverture au public.
  legal: {
    publisher: "À compléter : nom ou raison sociale, forme juridique, SIREN",
    address: "À compléter : adresse postale",
    email: "À compléter : adresse e-mail de contact",
    director: "À compléter : nom du directeur ou de la directrice de la publication",
    host: "À compléter : nom, adresse et téléphone de l'hébergeur",
  },
};

/** Adresse publique du site d'un artiste. */
export function siteUrl(slug: string) {
  if (!config.rootDomain) return `${config.url}/a/${slug}`;
  return `${new URL(config.url).protocol}//${slug}.${config.rootDomain}`;
}
