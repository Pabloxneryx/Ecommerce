import { ExhibitionForm } from "@/components/museum/admin/ExhibitionForm";
import { listArtists, listWorks } from "@/lib/museum/data";
import { demoWorks } from "@/lib/museum/demo";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Créer une exposition" };

export default async function NewExhibitionPage() {
  await requireMuseumAdmin();
  const [artists, works] = await Promise.all([listArtists(), listWorks()]);
  return <><h1 className="mb-8 text-4xl">Créer une exposition</h1><ExhibitionForm artists={artists} works={works.length ? works : demoWorks} /></>;
}
