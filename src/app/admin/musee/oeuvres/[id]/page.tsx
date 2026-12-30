import Link from "next/link";
import { notFound } from "next/navigation";
import { SculptureForm } from "@/components/museum/admin/SculptureForm";
import { WorkForm } from "@/components/museum/admin/WorkForm";
import { DeleteForm } from "@/components/museum/admin/forms";
import { listAllExhibitions, listArtists, listWorks } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";
import { deleteWork } from "../../actions";

export const metadata = { title: "Modifier une œuvre" };

export default async function WorkPage({ params }: PageProps<"/admin/musee/oeuvres/[id]">) {
  await requireMuseumAdmin();
  const { id } = await params;
  const [works, artists, expos] = await Promise.all([listWorks(), listArtists(), listAllExhibitions()]);
  const work = works.find((w) => w.id === id);
  if (!work) notFound();
  const used = expos.filter((e) => e.works[id]);
  return (
    <>
      <h1 className="mb-3 text-4xl">{work.title}</h1>
      <p className="mb-8 text-sm text-mute-m">{used.length ? <>{work.kind === "sculpture" ? "Exposée" : "Accrochée"} dans {used.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Link href={`/admin/musee/expositions/${e.id}`} className="underline underline-offset-4 hover:text-signal">{e.title}</Link></span>)}</> : "Dans aucune exposition"}</p>
      {work.kind === "sculpture" ? <SculptureForm key={work.image} work={work} artists={artists} /> : <WorkForm key={work.image} work={work} artists={artists} />}
      <div className="mt-14 border-t border-line-m pt-5">
        <DeleteForm action={deleteWork} fields={{ id }} label="Supprimer cette œuvre" message={`Supprimer « ${work.title} » ?${used.length ? " Elle sera aussi retirée des expositions." : ""} Cette action est définitive.`} />
      </div>
    </>
  );
}
