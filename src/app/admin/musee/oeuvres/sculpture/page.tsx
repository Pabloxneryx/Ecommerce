import { SculptureForm } from "@/components/museum/admin/SculptureForm";
import { listArtists } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Ajouter une sculpture" };

export default async function NewSculpturePage() {
  await requireMuseumAdmin();
  return <><h1 className="mb-8 text-4xl">Ajouter une sculpture</h1><SculptureForm artists={await listArtists()} /></>;
}
