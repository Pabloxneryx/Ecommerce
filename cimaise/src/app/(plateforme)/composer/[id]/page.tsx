import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCollective, saveCollective } from "@/actions/collectives";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Field, Form, Status, Submit } from "@/components/Form";
import { WorkChooser } from "@/components/WorkChooser";
import { requireAdmin } from "@/lib/auth";
import { getCollectives, getCollectiveWorks, getPublicWorks } from "@/lib/data";
import { LAYOUTS, PALETTES, THEMES } from "@/lib/themes";

export const metadata: Metadata = { title: "Composer une exposition", robots: { index: false } };

export default async function Page({ params }: PageProps<"/composer/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const c = id === "nouvelle" ? null : ((await getCollectives(true)).find((x) => x.id === Number(id)) ?? notFound());
  const [all, chosen] = await Promise.all([getPublicWorks(), c ? getCollectiveWorks(c.id) : []]);
  return (
    <div className="wrap page">
      <p><Link href="/composer">← Expositions collectives</Link></p>
      <h1>{c?.title ?? "Nouvelle exposition"}</h1>
      <Form action={saveCollective}>
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <div className="two">
          <div className="col">
            <Field label="Titre" name="title" required maxLength={120} defaultValue={c?.title} />
            <Field as="select" label="Thème" name="theme" defaultValue={c?.theme ?? "Cimaise"}>{THEMES.map((t) => <option key={t.label} value={t.label}>{t.label} ({LAYOUTS[t.look.layout].label.toLowerCase()}, {PALETTES[t.look.palette].label.toLowerCase()})</option>)}</Field>
            <label className="check"><input type="checkbox" name="published" defaultChecked={c?.published ?? false} /> Ouvrir au public</label>
          </div>
          <Field as="textarea" label="Texte de présentation" name="intro" rows={7} maxLength={4000} defaultValue={c?.intro} />
        </div>
        <WorkChooser all={all.map((w) => ({ id: w.id, title: w.title, artist: w.artist, src: w.images[0]?.src ?? "" }))} initial={chosen.map((w) => w.id)} />
        <Status />
        <Submit>Enregistrer</Submit>
      </Form>
      {c && <form action={deleteCollective} className="danger-zone"><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Supprimer l'exposition « ${c.title} » ? Les œuvres restent sur les sites des artistes.`}>Supprimer cette exposition</ConfirmButton></form>}
    </div>
  );
}
