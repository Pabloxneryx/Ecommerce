import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { site } from "@/lib/site";
import { price } from "@/lib/format";

export const metadata: Metadata = { title: "Livraison & retours", alternates: { canonical: "/livraison-retours" } };

export default function Shipping() {
  return (
    <Prose title="Livraison & retours">
      <h2>Livraison</h2>
      <ul>
        <li>Expédition sous 24 h ouvrées (commandes passées avant 14 h expédiées le jour même).</li>
        <li>Colissimo suivi, 2 à 3 jours ouvrés en France métropolitaine.</li>
        <li>Livraison offerte dès {price(site.freeShippingThreshold)} d&apos;achat, {price(site.shippingCost)} en dessous.</li>
        <li>Belgique, Luxembourg, Suisse : 3 à 5 jours ouvrés, mêmes conditions tarifaires.</li>
      </ul>
      <h2>Essai de {site.trialNights} nuits</h2>
      <p>Vous disposez de {site.trialNights} jours à compter de la réception pour nous retourner un produit qui ne vous convient pas, même utilisé (hors infusions ouvertes, brumes et bougies entamées pour des raisons d&apos;hygiène). Écrivez-nous à <a className="underline" href={`mailto:${site.email}`}>{site.email}</a> : nous vous envoyons une étiquette retour prépayée.</p>
      <h2>Droit de rétractation</h2>
      <p>Conformément à l&apos;article L221-18 du Code de la consommation, vous disposez dans tous les cas d&apos;un délai légal de 14 jours pour exercer votre droit de rétractation, sans avoir à justifier de motif.</p>
      <h2>Remboursement</h2>
      <p>Le remboursement est effectué sur le moyen de paiement initial sous 5 jours ouvrés après réception et contrôle du retour, et au plus tard 14 jours après l&apos;exercice du droit de rétractation.</p>
    </Prose>
  );
}
