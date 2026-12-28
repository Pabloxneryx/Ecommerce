import { saveArtist } from "@/app/admin/musee/actions";
import type { Artist } from "@/lib/museum/types";
import { ActionForm, Field } from "./forms";

export function ArtistForm({ artist }: { artist?: Artist }) {
  return (
    <ActionForm action={saveArtist} submit={artist ? "Enregistrer" : "Ajouter l'artiste"} className="max-w-xl">
      {artist && <input type="hidden" name="id" value={artist.id} />}
      <div className="space-y-5">
        <Field label="Nom"><input name="name" required maxLength={120} defaultValue={artist?.name} className="m-input" /></Field>
        <div className="grid grid-cols-2 gap-5">
          <Field label="Dates"><input name="dates" maxLength={60} defaultValue={artist?.dates} placeholder="née en 1984" className="m-input" /></Field>
          <Field label="Pays"><input name="country" maxLength={60} defaultValue={artist?.country} className="m-input" /></Field>
        </div>
        <Field label="Biographie"><textarea name="bio" rows={8} maxLength={5000} defaultValue={artist?.bio} className="m-input" /></Field>
      </div>
    </ActionForm>
  );
}
