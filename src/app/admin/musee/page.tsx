import Link from "next/link";
import { redirect } from "next/navigation";
import { StatueBand, statuesOf } from "@/components/museum/StatueBand";
import { WallElevation, bestWall } from "@/components/museum/WallElevation";
import { Submit } from "@/components/museum/admin/forms";
import { isAdmin } from "@/lib/admin";
import { hasDb } from "@/lib/db";
import { listAllExhibitions, museumReady } from "@/lib/museum/data";
import { initMuseum, moveExhibition, setPublished } from "./actions";

export default async function MuseumAdmin() {
  if (!(await isAdmin())) redirect("/admin");
  if (!hasDb) return <Notice title="Base de données absente">Renseignez la variable <code>DATABASE_URL</code> pour gérer le musée. En attendant, le site public montre les expositions de démonstration.</Notice>;
  if (!(await museumReady())) {
    return (
      <Notice title="Ouvrir le musée">
        <p>Il reste à créer les tables du musée dans votre base de données.</p>
        <form action={initMuseum} className="mt-6 flex flex-wrap gap-2">
          <Submit name="contenu" value="demo">Commencer avec les expositions de démonstration</Submit>
          <Submit name="contenu" value="vide" className="m-btn-line">Commencer avec un musée vide</Submit>
        </form>
      </Notice>
    );
  }
  const expos = await listAllExhibitions();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl">Expositions</h1>
        <Link href="/admin/musee/expositions/nouvelle" className="m-btn">Créer une exposition</Link>
      </div>
      {expos.length === 0 && <p className="mt-10 border-y border-line-m py-12">Aucune exposition. Ajoutez d&apos;abord vos <Link className="font-semibold underline underline-offset-4" href="/admin/musee/oeuvres">œuvres</Link>, puis créez une exposition pour les accrocher.</p>}
      <ul className="mt-8 border-t border-line-m">
        {expos.map((e, i) => {
          const wall = bestWall(e);
          const statues = statuesOf(e.rooms, e.works);
          return (
            <li key={e.id} className="grid gap-x-8 gap-y-3 border-b border-line-m py-5 md:grid-cols-[20rem_1fr_auto] md:items-center">
              <Link href={`/admin/musee/expositions/${e.id}`} tabIndex={-1} aria-hidden className="block">
                {wall ? <WallElevation expo={e} {...wall} className="block h-32 w-full" /> : statues.length ? <StatueBand works={statues} className="h-32 w-full" /> : <span className="grid h-32 place-items-center bg-line-m text-sm text-mute-m">Rien d&apos;accroché</span>}
              </Link>
              <div>
                <h2 className="text-2xl"><Link href={`/admin/musee/expositions/${e.id}`} className="hover:text-signal">{e.title}</Link></h2>
                <p className="mt-1.5 text-sm text-mute-m">{e.kind === "artiste" ? "Artiste" : "Sélection"}, {e.rooms.length} salle{e.rooms.length > 1 ? "s" : ""}, {Object.keys(e.works).length} œuvre{Object.keys(e.works).length > 1 ? "s" : ""}</p>
                <p className={`mt-1 text-sm font-semibold ${e.published ? "text-emerald-800" : "text-amber-800"}`}>{e.published ? "Ouverte au public" : "Brouillon"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={setPublished}>
                  <input type="hidden" name="id" value={e.id} />
                  <Submit name="published" value={e.published ? "0" : "1"} className="m-btn-line">{e.published ? "Fermer" : "Ouvrir au public"}</Submit>
                </form>
                <form action={moveExhibition} className="flex gap-1">
                  <input type="hidden" name="id" value={e.id} />
                  <button name="dir" value="up" disabled={i === 0} aria-label={`Monter ${e.title}`} className="m-chip disabled:cursor-default">↑</button>
                  <button name="dir" value="down" disabled={i === expos.length - 1} aria-label={`Descendre ${e.title}`} className="m-chip disabled:cursor-default">↓</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="max-w-xl pt-6"><h1 className="mb-4 text-4xl">{title}</h1><div className="leading-relaxed">{children}</div></div>;
}
