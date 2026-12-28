import { WorksBrowser } from "@/components/museum/admin/WorksBrowser";
import { listArtists, listWorks } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Œuvres" };

export default async function WorksPage() {
  await requireMuseumAdmin();
  const [works, artists] = await Promise.all([listWorks(), listArtists()]);
  return <WorksBrowser works={works} artists={artists} />;
}
