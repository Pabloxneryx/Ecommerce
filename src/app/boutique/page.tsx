import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog } from "./Catalog";

export const metadata: Metadata = {
  title: "Boutique : masques en soie, brumes d'oreiller, couvertures lestées",
  description: "Tous les produits Nocéa pour mieux dormir : masque en soie de mûrier, brume d'oreiller bio, couverture lestée, lampe réveil et coffrets cadeaux.",
  alternates: { canonical: "/boutique" },
};

export default function BoutiquePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-5xl text-night">La boutique</h1>
      <p className="mt-3 max-w-xl text-ink/75">Chaque objet a été choisi pour une étape précise de votre rituel du soir.</p>
      <Suspense>
        <Catalog />
      </Suspense>
    </div>
  );
}
