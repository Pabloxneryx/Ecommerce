import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Conditions générales de vente", alternates: { canonical: "/cgv" } };

// Modèle de CGV à faire valider par un professionnel du droit avant mise en ligne.
export default function Cgv() {
  const l = site.legal;
  return (
    <Prose title="Conditions générales de vente" intro="En vigueur au 1er décembre 2026.">
      <h2>1. Objet</h2>
      <p>Les présentes conditions régissent les ventes conclues sur le site {site.url} entre {l.company}, {l.address}, SIRET {l.siret} (ci-après « {site.name} ») et toute personne physique agissant en qualité de consommateur (ci-après « le Client »).</p>
      <h2>2. Prix</h2>
      <p>Les prix sont indiqués en euros toutes taxes comprises (TVA française incluse), hors frais de livraison, lesquels sont indiqués avant la validation de la commande.</p>
      <h2>3. Commande</h2>
      <p>La commande est validée après acceptation des présentes CGV et confirmation du paiement. {site.name} se réserve le droit d&apos;annuler toute commande en cas de litige existant avec le Client ou de suspicion de fraude.</p>
      <h2>4. Paiement</h2>
      <p>Le paiement s&apos;effectue par carte bancaire, Apple Pay ou Google Pay via le prestataire sécurisé Stripe. Le débit intervient à la validation de la commande.</p>
      <h2>5. Livraison</h2>
      <p>Les produits sont livrés à l&apos;adresse indiquée lors de la commande, dans les délais précisés sur la page Livraison & retours. En cas de retard supérieur à 30 jours, le Client peut annuler sa commande dans les conditions de l&apos;article L216-6 du Code de la consommation.</p>
      <h2>6. Droit de rétractation</h2>
      <p>Le Client dispose d&apos;un délai de 14 jours à compter de la réception pour exercer son droit de rétractation (art. L221-18 du Code de la consommation), étendu commercialement à {site.trialNights} jours. Sont exclus, conformément à l&apos;article L221-28, les biens descellés ne pouvant être renvoyés pour des raisons d&apos;hygiène (infusions ouvertes, brumes et bougies entamées).</p>
      <h2>7. Garanties légales</h2>
      <p>Les produits bénéficient de la garantie légale de conformité (art. L217-3 et suivants du Code de la consommation) pendant 2 ans à compter de la délivrance, et de la garantie des vices cachés (art. 1641 et suivants du Code civil).</p>
      <h2>8. Médiation</h2>
      <p>En cas de litige, le Client peut recourir gratuitement au médiateur de la consommation : [nom et coordonnées du médiateur]. Plateforme européenne de règlement des litiges : https://ec.europa.eu/consumers/odr.</p>
      <h2>9. Droit applicable</h2>
      <p>Les présentes CGV sont soumises au droit français.</p>
    </Prose>
  );
}
