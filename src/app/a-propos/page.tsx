import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Notre histoire", description: `Pourquoi nous avons créé ${site.name} : des rituels simples et des matières nobles pour mieux dormir.`, alternates: { canonical: "/a-propos" } };

export default function About() {
  return (
    <Prose title="Notre histoire" intro="Nous croyons qu'un bon sommeil ne s'achète pas : il se prépare.">
      <p>{site.name} est né d&apos;un constat simple : nous passons des heures à optimiser nos journées et presque aucune à préparer nos nuits. Or les études sur le sommeil convergent sur un point : la régularité et les signaux répétés chaque soir (lumière, odeur, température, silence) aident le corps à basculer vers le repos.</p>
      <h2>Ce que nous faisons</h2>
      <p>Nous sélectionnons un petit nombre d&apos;objets, chacun dédié à une étape du rituel du soir, et nous les choisissons sans compromis sur les matières : soie de mûrier, céramique, cire de soja, plantes issues de l&apos;agriculture biologique.</p>
      <h2>Ce que nous ne faisons pas</h2>
      <ul>
        <li>Pas de promesses miracles : nos produits ne soignent pas l&apos;insomnie et ne remplacent pas un avis médical.</li>
        <li>Pas de faux prix barrés ni de faux avis : nos prix sont nos prix, nos avis viennent de clients vérifiés.</li>
        <li>Pas de surplus : des collections courtes, réassorties plutôt que renouvelées.</li>
      </ul>
      <h2>Notre engagement</h2>
      <p>{site.trialNights} nuits pour essayer, des retours gratuits et une équipe qui répond en moins de 24 h ouvrées. <Link href="/boutique" className="underline">Découvrir la boutique →</Link></p>
    </Prose>
  );
}
