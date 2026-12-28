"use client";

import { useState } from "react";
import { saveExhibition } from "@/app/admin/musee/actions";
import type { Artist, Exhibition } from "@/lib/museum/types";
import { ActionForm, Field } from "./forms";

export function ExhibitionForm({ expo, artists }: { expo?: Exhibition; artists: Artist[] }) {
  const [kind, setKind] = useState(expo?.kind ?? "artiste");
  return (
    <ActionForm action={saveExhibition} submit={expo ? "Enregistrer les textes" : "Créer l'exposition"} className="max-w-xl">
      {expo && <input type="hidden" name="id" value={expo.id} />}
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Type d&apos;exposition</legend>
          <div className="grid grid-cols-2 border border-line-m bg-white text-sm">
            {([["artiste", "Un artiste"], ["selection", "Une sélection d'œuvres"]] as const).map(([v, l]) => (
              <label key={v} className="cursor-pointer px-4 py-3 text-center has-checked:bg-ink-m has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-signal">
                <input type="radio" name="kind" value={v} checked={kind === v} onChange={() => setKind(v)} className="sr-only" />{l}
              </label>
            ))}
          </div>
        </fieldset>
        {kind === "artiste" && (
          <Field label="Artiste" hint={expo ? undefined : "Ses œuvres seront accrochées automatiquement. Vous pourrez tout modifier ensuite."}>
            <select name="artistId" defaultValue={expo?.artistId ?? ""} className="m-input">
              <option value="">Choisir un artiste</option>
              {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Titre"><input name="title" required maxLength={160} defaultValue={expo?.title} className="m-input" /></Field>
        <Field label="Sous-titre"><input name="subtitle" maxLength={200} defaultValue={expo?.subtitle} className="m-input" /></Field>
        <Field label="Présentation"><textarea name="intro" rows={6} maxLength={5000} defaultValue={expo?.intro} className="m-input" /></Field>
      </div>
    </ActionForm>
  );
}
