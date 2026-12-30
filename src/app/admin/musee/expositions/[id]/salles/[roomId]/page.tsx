import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomEditor } from "@/components/museum/admin/RoomEditor";
import { DeleteForm } from "@/components/museum/admin/forms";
import { getExhibitionById, listWorks } from "@/lib/museum/data";
import { doorsOf } from "@/lib/museum/layout";
import { requireMuseumAdmin } from "@/lib/museum/require";
import { deleteRoom } from "../../../../actions";

export const metadata = { title: "Salle" };

export default async function RoomPage({ params }: PageProps<"/admin/musee/expositions/[id]/salles/[roomId]">) {
  await requireMuseumAdmin();
  const { id, roomId } = await params;
  const [expo, works] = await Promise.all([getExhibitionById(id), listWorks()]);
  const index = expo?.rooms.findIndex((r) => r.id === roomId) ?? -1;
  if (!expo || index < 0) notFound();
  const elsewhere = expo.rooms.flatMap((r, i) => (i === index ? [] : [...r.placements, ...r.sculptures].map((p) => [p.workId, i + 1] as const)));
  return (
    <>
      <p className="mb-3 text-sm"><Link href={`/admin/musee/expositions/${id}`} className="text-mute-m hover:text-signal">← {expo.title}</Link></p>
      <RoomEditor key={roomId} expoId={id} number={index + 1} initial={expo.rooms[index]} works={works} doors={doorsOf(index, expo.rooms.length)} elsewhere={Object.fromEntries(elsewhere)} />
      <div className="mt-14 border-t border-line-m pt-5"><DeleteForm action={deleteRoom} fields={{ id, roomId }} label="Supprimer cette salle" message={`Supprimer la salle « ${expo.rooms[index].name} » ? Les œuvres restent dans votre fonds.`} /></div>
    </>
  );
}
