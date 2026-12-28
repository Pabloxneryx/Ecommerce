import { WorkForm } from "@/components/museum/admin/WorkForm";
import { listArtists } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Ajouter une œuvre" };

export default async function NewWorkPage() {
  await requireMuseumAdmin();
  return <><h1 className="mb-8 text-4xl">Ajouter une œuvre</h1><WorkForm artists={await listArtists()} /></>;
}
