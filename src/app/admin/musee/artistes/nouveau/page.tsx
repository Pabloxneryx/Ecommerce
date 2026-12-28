import { ArtistForm } from "@/components/museum/admin/ArtistForm";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Ajouter un artiste" };

export default async function NewArtistPage() {
  await requireMuseumAdmin();
  return <><h1 className="mb-8 text-4xl">Ajouter un artiste</h1><ArtistForm /></>;
}
