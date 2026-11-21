import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default function Contact() {
  return (
    <Prose title="Contact" intro="Une question sur un produit, une commande ou un cadeau ? Nous répondons sous 24 h ouvrées.">
      <p>E-mail : <a className="underline" href={`mailto:${site.email}`}>{site.email}</a></p>
      <p>Pensez à indiquer votre numéro de commande (8 caractères, visible sur la page de confirmation) pour un traitement plus rapide.</p>
      <p>Adresse postale : {site.legal.address}</p>
    </Prose>
  );
}
