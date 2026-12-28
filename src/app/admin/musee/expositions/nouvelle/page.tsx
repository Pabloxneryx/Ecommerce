import { ExhibitionForm } from "@/components/museum/admin/ExhibitionForm";
import { listArtists } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Créer une exposition" };

export default async function NewExhibitionPage() {
  await requireMuseumAdmin();
  return <><h1 className="mb-8 text-4xl">Créer une exposition</h1><ExhibitionForm artists={await listArtists()} /></>;
}
