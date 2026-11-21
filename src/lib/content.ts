import { site } from "./site";
import { price } from "./format";

export const generalFaq: [string, string][] = [
  [
    `Comment fonctionne l'essai de ${site.trialNights} nuits ?`,
    `Testez vos produits pendant ${site.trialNights} nuits. S'ils ne vous conviennent pas, écrivez-nous : nous vous envoyons une étiquette retour gratuite et vous remboursons sous 5 jours ouvrés après réception. (Hors infusions ouvertes et brumes entamées, pour des raisons d'hygiène.)`,
  ],
  [
    "Quels sont les délais de livraison ?",
    `Les commandes passées avant 14 h en semaine sont expédiées le jour même. Comptez 2 à 3 jours ouvrés en Colissimo suivi en France métropolitaine. Livraison offerte dès ${price(site.freeShippingThreshold)}, sinon ${price(site.shippingCost)}.`,
  ],
  [
    "Livrez-vous hors de France ?",
    "Nous livrons actuellement la France métropolitaine, la Belgique, le Luxembourg et la Suisse. Écrivez-nous pour toute autre destination.",
  ],
  [
    "Quels moyens de paiement acceptez-vous ?",
    "Carte bancaire (CB, Visa, Mastercard), Apple Pay et Google Pay. Le paiement est traité par Stripe : nous n'avons jamais accès à vos données bancaires.",
  ],
  [
    "Puis-je offrir un produit ?",
    "Oui. Ajoutez un message cadeau lors de la commande : il sera imprimé sur une carte et aucun prix ne figurera dans le colis.",
  ],
  [
    "Vos produits sont-ils des dispositifs médicaux ?",
    "Non. Nos produits accompagnent une routine de détente et ne remplacent pas un avis médical. En cas de troubles du sommeil persistants, consultez un professionnel de santé.",
  ],
];
