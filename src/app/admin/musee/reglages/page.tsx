import { ActionForm, Field } from "@/components/museum/admin/forms";
import { getSettings } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";
import { saveSettings } from "../actions";

export const metadata = { title: "Réglages" };

export default async function SettingsPage() {
  await requireMuseumAdmin();
  const s = await getSettings();
  return (
    <>
      <h1 className="mb-8 text-4xl">Réglages</h1>
      <ActionForm action={saveSettings} submit="Enregistrer" className="max-w-xl">
        <div className="space-y-5">
          <Field label="Nom du musée"><input name="name" required maxLength={80} defaultValue={s.name} className="m-input" /></Field>
          <Field label="Texte d'accueil" hint="Affiché en haut de la page d'accueil et dans les résultats de recherche."><textarea name="intro" rows={4} maxLength={600} defaultValue={s.intro} className="m-input" /></Field>
        </div>
      </ActionForm>
    </>
  );
}
