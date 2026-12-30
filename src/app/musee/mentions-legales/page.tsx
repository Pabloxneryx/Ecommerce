import type { Metadata } from "next";
import { getSettings } from "@/lib/museum/data";

export const metadata: Metadata = { title: "Mentions légales" };

// À compléter avec les informations de l'éditeur du site.
const editor = { name: "[Nom ou raison sociale]", address: "[Adresse]", contact: "[Adresse e-mail]", director: "[Directeur de la publication]" };

export default async function Legal() {
  const { name } = await getSettings();
  return (
    <div className="max-w-2xl px-5 pt-8 leading-relaxed sm:px-8 sm:pt-14">
      <h1 className="text-4xl sm:text-5xl">Mentions légales</h1>
      <h2 className="mt-10 text-2xl">Éditeur</h2>
      <p className="mt-3">{name}<br />{editor.name}<br />{editor.address}<br />{editor.contact}<br />Directeur de la publication : {editor.director}</p>
      <h2 className="mt-10 text-2xl">Hébergement</h2>
      <p className="mt-3">Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis</p>
      <h2 className="mt-10 text-2xl">Œuvres</h2>
      <p className="mt-3">Les crédits de chaque œuvre figurent sur sa fiche. Toute reproduction demande l&apos;accord des ayants droit.</p>
      <h2 className="mt-10 text-2xl">Données personnelles</h2>
      <p className="mt-3">La visite ne demande aucune information et ne dépose aucun cookie.</p>
    </div>
  );
}
