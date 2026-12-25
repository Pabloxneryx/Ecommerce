import { saveWork } from "@/actions/studio";
import { STATUSES, type Work } from "@/lib/options";
import { Field, Form, Status, Submit } from "./Form";
import { ImagePicker } from "./ImagePicker";

const fr = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function WorkForm({ work, series }: { work?: Work; series: string[] }) {
  return (
    <Form action={saveWork} className="two">
      <input type="hidden" name="id" value={work?.id ?? ""} />
      <div className="col">
        <ImagePicker label="Images" max={8} initial={work?.images.map(({ id, width, height }) => ({ id, width, height })) ?? []} hint="JPEG ou PNG, jusqu'à 8 vues. La première est l'image principale." />
      </div>
      <div className="col">
        <Field label="Titre" name="title" required maxLength={160} defaultValue={work?.title} />
        <div className="line">
          <Field label="Technique" name="technique" maxLength={160} defaultValue={work?.technique} placeholder="Huile sur toile" />
          <Field label="Année" name="year" maxLength={20} defaultValue={work?.year} className="short" />
        </div>
        <div className="line">
          <Field label="Hauteur (cm)" name="height" inputMode="decimal" defaultValue={fr(work?.height)} />
          <Field label="Largeur (cm)" name="width" inputMode="decimal" defaultValue={fr(work?.width)} />
          <Field label="Profondeur (cm)" name="depth" inputMode="decimal" defaultValue={fr(work?.depth)} />
        </div>
        <Field label="Série (facultatif)" name="series" maxLength={80} defaultValue={work?.series} list="series" hint="Les œuvres d'une même série sont regroupées sur votre site." />
        <datalist id="series">{series.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="line">
          <Field as="select" label="État" name="status" defaultValue={work?.status ?? "disponible"}>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Field>
          <Field label="Prix en euros (facultatif)" name="price" inputMode="decimal" defaultValue={work?.price_cents == null ? "" : fr(work.price_cents / 100)} hint="Affiché seulement si l'œuvre est disponible." />
        </div>
        <Field as="textarea" label="Texte (facultatif)" name="description" rows={6} maxLength={4000} defaultValue={work?.description} />
        <label className="check"><input type="checkbox" name="visible" defaultChecked={work?.visible ?? true} /> Montrer sur mon site</label>
        <Status />
        <Submit>{work ? "Enregistrer" : "Accrocher l'œuvre"}</Submit>
      </div>
    </Form>
  );
}
