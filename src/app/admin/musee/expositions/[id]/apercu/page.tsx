import { notFound } from "next/navigation";
import { Visit } from "@/components/museum/Visit";
import { getExhibitionById } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Aperçu" };

export default async function PreviewPage({ params, searchParams }: PageProps<"/admin/musee/expositions/[id]/apercu">) {
  await requireMuseumAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const expo = await getExhibitionById(id);
  if (!expo || expo.rooms.length === 0) notFound();
  // ?salle=<identifiant> : aperçu ouvert depuis l'éditeur d'une salle, où l'on revient en quittant.
  const room = expo.rooms.findIndex((r) => r.id === query.salle);
  const back = `/admin/musee/expositions/${expo.id}`;
  return <Visit expo={expo} exitHref={room >= 0 ? `${back}/salles/${expo.rooms[room].id}` : back} start={Math.max(0, room)} />;
}
