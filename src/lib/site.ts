// Configuration centrale de la marque : changez ces valeurs pour rebrander la boutique.
export const site = {
  name: "Nocéa",
  tagline: "Rituels du sommeil",
  description:
    "Nocéa crée des objets et rituels pensés pour mieux dormir : soie de mûrier, aromathérapie, lumière naturelle. Livraison offerte dès 60 €, 30 nuits pour essayer.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://nocea.vercel.app",
  email: "bonjour@nocea.fr",
  locale: "fr-FR",
  currency: "EUR",
  // Seuils commerciaux (en centimes)
  freeShippingThreshold: 6000,
  shippingCost: 490,
  trialNights: 30,
  // Code de bienvenue offert à l'inscription newsletter
  welcomeCode: "BIENVENUE10",
  welcomePercent: 10,
  // Mentions légales : à compléter avant mise en ligne
  legal: {
    company: "[Raison sociale]",
    address: "[Adresse du siège]",
    siret: "[SIRET]",
    vat: "[N° TVA intracommunautaire]",
    director: "[Directeur de la publication]",
    host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  },
} as const;
