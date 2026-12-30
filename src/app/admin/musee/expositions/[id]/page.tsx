import Link from "next/link";
import { notFound } from "next/navigation";
import { StatueBand, statuesOf } from "@/components/museum/StatueBand";
import { WallElevation, bestWall } from "@/components/museum/WallElevation";
import { Composer } from "@/components/museum/admin/Composer";
import { DecorForm } from "@/components/museum/admin/DecorForm";
import { ExhibitionForm } from "@/components/museum/admin/ExhibitionForm";
import { DeleteForm, Submit } from "@/components/museum/admin/forms";
import { getExhibitionById, listArtists, listWorks } from "@/lib/museum/data";
import { conflicts, doorsOf, floorConflicts, tour } from "@/lib/museum/layout";
import { requireMuseumAdmin } from "@/lib/museum/require";
import { WALLS, roomSizes, sizeOf, type SizeId } from "@/lib/museum/types";
import { addRoom, deleteExhibition, moveRoom, setPublished } from "../../actions";

export const metadata = { title: "Modifier une exposition" };

export default async function ExhibitionAdminPage({ params }: PageProps<"/admin/musee/expositions/[id]">) {
  await requireMuseumAdmin();
  const { id } = await params;
  const [expo, artists, works] = await Promise.all([getExhibitionById(id), listArtists(), listWorks()]);
  if (!expo) notFound();
  const base = `/admin/musee/expositions/${id}`;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">{expo.title}</h1>
          <p className={`mt-2 text-sm font-semibold ${expo.published ? "text-emerald-800" : "text-amber-800"}`}>{expo.published ? "Ouverte au public" : "Brouillon, visible de vous seul"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {expo.rooms.length > 0 && <Link href={`${base}/apercu`} className="m-btn-line">Visiter en 3D</Link>}
          <form action={setPublished}>
            <input type="hidden" name="id" value={id} />
            <Submit name="published" value={expo.published ? "0" : "1"} className={expo.published ? "m-btn-line" : "m-btn"}>{expo.published ? "Fermer au public" : "Ouvrir au public"}</Submit>
          </form>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-2xl">Salles</h2>
        <p className="mt-1.5 text-sm text-mute-m">Les salles se traversent dans cet ordre. Ouvrez une salle pour régler ses murs et son accrochage.</p>
        <ol className="mt-5 grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {expo.rooms.map((room, i) => {
            const wall = bestWall({ ...expo, rooms: [room] })?.wall;
            const statues = statuesOf([room], expo.works);
            const issues = WALLS.reduce((n, w) => n + conflicts(room, w, expo.works, doorsOf(i, expo.rooms.length)).size, floorConflicts(room, expo.works, doorsOf(i, expo.rooms.length)).size);
            const count = room.placements.length + room.sculptures.length;
            return (
              <li key={room.id} className="bg-white">
                <Link href={`${base}/salles/${room.id}`} className="group block">
                  {!wall && statues.length ? <StatueBand works={statues} className="h-44 w-full" /> : <WallElevation expo={expo} room={i} wall={wall ?? "N"} className="block h-44 w-full" />}
                  <span className="block px-4 pt-3 font-semibold group-hover:text-signal">{i + 1}. {room.name}</span>
                </Link>
                <div className="flex items-center justify-between gap-3 px-4 pb-2">
                  <p className="text-sm text-mute-m">{count} œuvre{count > 1 ? "s" : ""}, {room.width.toLocaleString("fr-FR")} × {room.depth.toLocaleString("fr-FR")} m{issues > 0 && <span className="block font-semibold text-red-700">Accrochage à revoir</span>}</p>
                  <form action={moveRoom} className="flex">
                    <input type="hidden" name="id" value={id} /><input type="hidden" name="roomId" value={room.id} />
                    <button name="dir" value="up" disabled={i === 0} aria-label={`Avancer ${room.name}`} className="m-chip">←</button>
                    <button name="dir" value="down" disabled={i === expo.rooms.length - 1} aria-label={`Reculer ${room.name}`} className="m-chip">→</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ol>
        <form action={addRoom} className="mt-6 flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={id} />
          <select name="size" aria-label="Taille de la nouvelle salle" className="m-input w-auto">
            <option value="">Taille habituelle</option>
            {(Object.keys(roomSizes) as SizeId[]).map((s) => <option key={s} value={s}>{roomSizes[s].name}</option>)}
          </select>
          <Submit className="m-btn-line">Ajouter une salle</Submit>
        </form>
      </section>

      {expo.rooms.length > 0 && (
        <section className="mt-16 border-t border-line-m pt-8">
          <h2 className="text-2xl">Décor</h2>
          <p className="mb-6 mt-1.5 max-w-2xl text-sm leading-relaxed text-mute-m">Réglez l&apos;ambiance de toutes les salles. L&apos;accrochage ne change pas. Pour en varier une seule, ouvrez-la.</p>
          <DecorForm expoId={id} count={expo.rooms.length} works={expo.works} room={expo.rooms.find((r) => r.placements.length || r.sculptures.length) ?? expo.rooms[0]} />
        </section>
      )}

      <section className="mt-16 border-t border-line-m pt-8">
        <h2 className="text-2xl">Accrochage automatique</h2>
        <p className="mb-5 mt-1.5 max-w-2xl text-sm leading-relaxed text-mute-m">Choisissez les œuvres dans l&apos;ordre de la visite. Le musée crée le nombre de salles nécessaire et répartit les tableaux sur les murs et les sculptures au sol.</p>
        {works.length ? <Composer format={sizeOf(expo.rooms[0] ?? { width: 0, depth: 0, height: 0 }) ?? ""} key={expo.rooms.map((r) => r.id).join()} expoId={id} works={works} initial={[...new Set(tour(expo).map((s) => s.work.id))]} hasHanging={expo.rooms.some((r) => r.placements.length > 0 || r.sculptures.length > 0 || r.text)} /> : <p>Ajoutez d&apos;abord des <Link href="/admin/musee/oeuvres" className="font-semibold underline underline-offset-4">œuvres</Link>.</p>}
      </section>

      <section className="mt-16 border-t border-line-m pt-8">
        <h2 className="mb-5 text-2xl">Textes</h2>
        <ExhibitionForm expo={expo} artists={artists} />
      </section>
      <div className="mt-16 border-t border-line-m pt-5"><DeleteForm action={deleteExhibition} fields={{ id }} label="Supprimer cette exposition" message={`Supprimer « ${expo.title} » et ses salles ? Les œuvres restent dans votre fonds. Cette action est définitive.`} /></div>
    </>
  );
}
