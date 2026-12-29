import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteWork } from "@/actions/studio";
import { ConfirmButton } from "@/components/ConfirmButton";
import { WorkForm } from "@/components/WorkForm";
import { requireUser } from "@/lib/auth";
import { getWorks } from "@/lib/data";

export const metadata: Metadata = { title: "Modifier une œuvre" };

export default async function Page({ params }: PageProps<"/espace/oeuvres/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  const works = await getWorks(user.id, true);
  const work = works.find((w) => w.id === id) ?? notFound();
  return (
    <>
      <div className="head"><h1>{work.title}</h1><Link className="btn ghost" href={`/espace/certificats?oeuvre=${work.id}`}>Établir un certificat</Link></div>
      <WorkForm key={work.id} work={work} series={[...new Set(works.map((w) => w.series).filter(Boolean))]} />
      <form action={deleteWork} className="danger-zone"><input type="hidden" name="id" value={work.id} /><ConfirmButton message={`Supprimer « ${work.title} » et ses images ? Cette action est définitive.`}>Supprimer cette œuvre</ConfirmButton></form>
    </>
  );
}
