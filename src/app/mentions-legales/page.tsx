import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default function Mentions() {
  const l = site.legal;
  return (
    <Prose title="Mentions légales">
      <h2>Éditeur</h2>
      <p>{l.company}<br />{l.address}<br />SIRET : {l.siret}<br />TVA : {l.vat}<br />Contact : {site.email}</p>
      <p>Directeur de la publication : {l.director}</p>
      <h2>Hébergement</h2>
      <p>{l.host}</p>
      <h2>Propriété intellectuelle</h2>
      <p>L&apos;ensemble des contenus de ce site (textes, visuels, logo) est la propriété exclusive de {site.name}. Toute reproduction sans autorisation est interdite.</p>
    </Prose>
  );
}
