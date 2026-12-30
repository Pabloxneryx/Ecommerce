"use client";

import { useState } from "react";
import { saveWork } from "@/app/admin/musee/actions";
import { imageUrl, type Artist, type Work } from "@/lib/museum/types";
import { ActionForm, Field } from "./forms";
import { uploadImage } from "./upload";

export const show = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
export const read = (s: string) => Number(s.replace(",", "."));

/** Titre, artiste, date et technique : communs aux tableaux et aux sculptures. */
export function Identity({ work, artists, technique }: { work?: Work; artists: Artist[]; technique: string }) {
  return (
    <>
      <Field label="Titre"><input name="title" required maxLength={300} defaultValue={work?.title} className="m-input" /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Artiste">
          <select name="artistId" defaultValue={work?.artistId ?? ""} className="m-input">
            <option value="">Non précisé</option>
            {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Date"><input name="year" maxLength={60} defaultValue={work?.year} placeholder="1889" className="m-input" /></Field>
      </div>
      <Field label="Technique"><input name="technique" maxLength={200} defaultValue={work?.technique} placeholder={technique} className="m-input" /></Field>
    </>
  );
}

export function Texts({ work }: { work?: Work }) {
  return (
    <>
      <Field label="Texte du cartel" hint="Deux ou trois phrases, lues par le visiteur devant l'œuvre."><textarea name="description" rows={5} maxLength={5000} defaultValue={work?.description} className="m-input" /></Field>
      <Field label="Crédit"><input name="credit" maxLength={300} defaultValue={work?.credit} placeholder="Collection particulière" className="m-input" /></Field>
    </>
  );
}

export function WorkForm({ work, artists }: { work?: Work; artists: Artist[] }) {
  const [image, setImage] = useState(work?.image ?? "");
  const [ratio, setRatio] = useState(work ? work.widthCm / work.heightCm : 0);
  const [h, setH] = useState(work ? show(work.heightCm) : "");
  const [w, setW] = useState(work ? show(work.widthCm) : "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setNote("");
    try {
      const r = await uploadImage(file);
      setImage(r.id);
      setRatio(r.ratio);
      if (read(h) > 0) setW(show(read(h) * r.ratio));
    } catch (e) {
      setNote(`Image non envoyée : ${(e as Error).message}.`);
    }
    setBusy(false);
  };

  return (
    <ActionForm action={saveWork} submit={work ? "Enregistrer" : "Ajouter l'œuvre"} className="grid max-w-5xl gap-x-12 gap-y-8 md:grid-cols-[1fr_1.4fr] [&>div:last-child]:md:col-start-2 [&>div:last-child]:mt-0">
      <div>
        {work && <input type="hidden" name="id" value={work.id} />}
        <input type="hidden" name="image" value={image} />
        <input type="hidden" name="kind" value="tableau" />
        <label className="group relative block cursor-pointer border border-line-m bg-white p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image ? <img src={imageUrl(image, "small")} alt="" className="mx-auto max-h-[26rem]" /> : <span className="grid h-64 place-items-center text-center text-sm text-mute-m">Déposez une photo de l&apos;œuvre ici</span>}
          <input type="file" accept="image/*" className="peer sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
          <span className="mt-4 block text-center text-sm font-semibold underline underline-offset-4 group-hover:text-signal peer-focus-visible:text-signal">{busy ? "Envoi en cours…" : image ? "Remplacer l'image" : "Choisir une image"}</span>
        </label>
        <p className="mt-2 text-xs leading-relaxed text-mute-m">Photo cadrée au bord de l&apos;œuvre, sans cadre ni mur visible.</p>
        {note && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{note}</p>}
      </div>
      <div className="space-y-5">
        <Identity work={work} artists={artists} technique="Huile sur toile" />
        <div className="grid grid-cols-2 gap-5">
          <Field label="Hauteur (cm)"><input name="heightCm" inputMode="decimal" required value={h} className="m-input" onChange={(e) => { setH(e.target.value); if (ratio && read(e.target.value) > 0) setW(show(read(e.target.value) * ratio)); }} /></Field>
          <Field label="Largeur (cm)"><input name="widthCm" inputMode="decimal" required value={w} className="m-input" onChange={(e) => setW(e.target.value)} /></Field>
        </div>
        <p className="text-xs leading-relaxed text-mute-m">Ces dimensions fixent la taille de l&apos;œuvre dans les salles. La largeur se calcule à partir de la hauteur et des proportions de l&apos;image.</p>
        <Texts work={work} />
      </div>
    </ActionForm>
  );
}
