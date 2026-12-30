"use client";

import { useMemo, useState } from "react";
import { saveExhibition } from "@/app/admin/musee/actions";
import { applyDecor, decorOf, presetOf, type Decor } from "@/lib/museum/environments";
import { compose } from "@/lib/museum/layout";
import { roomSizes, type Artist, type Exhibition, type SizeId, type Work } from "@/lib/museum/types";
import { DecorPicker } from "./DecorPicker";
import { ActionForm, Field } from "./forms";
import { SizePicker } from "./SizePicker";

/** Décor de la future exposition, montré sur les œuvres de l'artiste choisi ou, à défaut, sur quelques œuvres du fonds. */
function NewDecor({ works, artist }: { works: Work[]; artist: string }) {
  const [decor, setDecor] = useState<Decor>({ ...presetOf("verriere"), frame: "noir" });
  const [size, setSize] = useState<SizeId | null>(null);
  const sample = useMemo(() => {
    const own = works.filter((w) => w.artistId === artist);
    return (own.length ? own : works).slice(0, 6);
  }, [works, artist]);
  const byId = useMemo(() => Object.fromEntries(sample.map((w) => [w.id, w])), [sample]);
  const base = useMemo(() => ({ ...compose(sample, () => "apercu", undefined, size ? roomSizes[size] : undefined)[0], name: "Votre exposition" }), [sample, size]);
  const room = useMemo(() => applyDecor(base, decor), [base, decor]);
  return (
    <>
    <section className="mt-12 border-t border-line-m pt-8">
      <h2 className="text-2xl">Taille des salles</h2>
      <p className="mb-6 mt-1.5 max-w-2xl text-sm leading-relaxed text-mute-m">Le musée crée le nombre de salles qu&apos;il faut pour vos œuvres. Chaque salle peut ensuite avoir ses propres dimensions.</p>
      <input type="hidden" name="size" value={size ?? ""} />
      <SizePicker value={size} onPick={setSize} auto />
    </section>
    <section className="mt-12 border-t border-line-m pt-8">
      <h2 className="text-2xl">Décor</h2>
      <p className="mb-6 mt-1.5 max-w-2xl text-sm leading-relaxed text-mute-m">Il sera repris dans toutes les salles. Tout reste modifiable ensuite, salle par salle.</p>
      <input type="hidden" name="decor" value={JSON.stringify(decorOf(decor))} />
      <DecorPicker decor={decor} room={room} works={byId} onChange={(p) => setDecor((d) => ({ ...d, ...p }))} />
    </section>
    </>
  );
}

export function ExhibitionForm({ expo, artists, works = [] }: { expo?: Exhibition; artists: Artist[]; works?: Work[] }) {
  const [artist, setArtist] = useState(expo?.artistId ?? "");
  const [kind, setKind] = useState(expo?.kind ?? "artiste");
  return (
    <ActionForm action={saveExhibition} submit={expo ? "Enregistrer les textes" : "Créer l'exposition"}>
      {expo && <input type="hidden" name="id" value={expo.id} />}
      <div className="max-w-xl space-y-5">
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
            <select name="artistId" value={artist} onChange={(e) => setArtist(e.target.value)} className="m-input">
              <option value="">Choisir un artiste</option>
              {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Titre"><input name="title" required maxLength={160} defaultValue={expo?.title} className="m-input" /></Field>
        <Field label="Sous-titre"><input name="subtitle" maxLength={200} defaultValue={expo?.subtitle} className="m-input" /></Field>
        <Field label="Présentation"><textarea name="intro" rows={6} maxLength={5000} defaultValue={expo?.intro} className="m-input" /></Field>
      </div>
      {!expo && <NewDecor works={works} artist={kind === "artiste" ? artist : ""} />}
    </ActionForm>
  );
}
