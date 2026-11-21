import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Politique de confidentialité", alternates: { canonical: "/confidentialite" } };

export default function Privacy() {
  return (
    <Prose title="Politique de confidentialité">
      <h2>Données collectées</h2>
      <p>Nous collectons uniquement les données nécessaires au traitement de vos commandes (nom, adresse, e-mail, téléphone), à l&apos;envoi de la newsletter si vous y avez consenti, et à la publication de vos avis (prénom et initiale ; votre e-mail n&apos;est jamais publié).</p>
      <h2>Paiement</h2>
      <p>Les paiements sont traités par Stripe. {site.name} n&apos;a jamais accès à vos données bancaires.</p>
      <h2>Cookies</h2>
      <p>Ce site n&apos;utilise aucun cookie publicitaire ni de mesure d&apos;audience tiers. Votre panier est conservé dans le stockage local de votre navigateur.</p>
      <h2>Durée de conservation</h2>
      <p>Données de commande : 10 ans (obligations comptables). Newsletter : jusqu&apos;à désinscription ou 3 ans sans interaction.</p>
      <h2>Vos droits</h2>
      <p>Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement et d&apos;opposition. Écrivez-nous à {site.email}. Vous pouvez également saisir la CNIL (www.cnil.fr).</p>
    </Prose>
  );
}
