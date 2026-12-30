"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { addWorks } from "@/app/admin/musee/actions";
import { dimensions, imageUrl, type Artist, type Work } from "@/lib/museum/types";
import { uploadImage } from "./upload";

export function WorksBrowser({ works, artists }: { works: Work[]; artists: Artist[] }) {
  const [q, setQ] = useState("");
  const [artist, setArtist] = useState("");
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const needle = q.trim().toLowerCase();
  const list = works.filter((w) => (!artist || w.artistId === artist) && (!needle || `${w.title} ${w.artistName ?? ""} ${w.year}`.toLowerCase().includes(needle)));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const all = [...files].slice(0, 60);
    const failed: string[] = files.length > 60 ? ["60 images au maximum par envoi : les suivantes ont été ignorées."] : [];
    setErrors([]);
    for (const [i, f] of all.entries()) {
      setProgress(`Envoi ${i + 1} sur ${all.length}`);
      try {
        const r = await uploadImage(f);
        // Chaque fiche est créée aussitôt : une erreur en cours de route ne fait pas perdre les précédentes.
        await addWorks(artist, [{ image: r.id, ratio: r.ratio, title: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() }]);
      } catch (e) {
        failed.push(`${f.name} : ${(e as Error).message}`);
      }
    }
    setErrors(failed);
    setProgress(null);
    if (input.current) input.current.value = "";
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl">Œuvres</h1>
        <div className="flex flex-wrap gap-2">
          <button className="m-btn-line" disabled={progress !== null} onClick={() => input.current?.click()}>{progress ?? "Ajouter plusieurs images"}</button>
          <Link href="/admin/musee/oeuvres/sculpture" className="m-btn-line">Ajouter une sculpture</Link>
          <Link href="/admin/musee/oeuvres/nouvelle" className="m-btn">Ajouter une œuvre</Link>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        </div>
      </div>
      {errors.length > 0 && <ul role="alert" className="mt-4 text-sm font-semibold text-red-700">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="mt-6 flex flex-wrap gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un titre, un artiste, une date" aria-label="Rechercher" className="m-input max-w-sm" />
        <select value={artist} onChange={(e) => setArtist(e.target.value)} aria-label="Filtrer par artiste" className="m-input max-w-56">
          <option value="">Tous les artistes</option>
          {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      <p className="mt-3 text-xs text-mute-m">L&apos;ajout par lot crée une fiche par image, attribuée à l&apos;artiste filtré, avec 60 cm sur le plus grand côté. Complétez ensuite les dimensions réelles.</p>
      {list.length === 0 ? <p className="mt-10 border-y border-line-m py-12">{works.length ? "Aucune œuvre ne correspond à cette recherche." : "Le fonds est vide. Ajoutez vos premières images pour pouvoir les accrocher."}</p> : (
        <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((w) => (
            <li key={w.id}>
              <Link href={`/admin/musee/oeuvres/${w.id}`} className="group block text-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="flex h-44 items-end"><img src={imageUrl(w.image, "small")} alt="" loading="lazy" className="max-h-44 max-w-full" /></span>
                <span className="mt-2.5 block font-semibold leading-snug group-hover:text-signal">{w.title}</span>
                <span className="block text-mute-m">{w.artistName ?? "Artiste non précisé"}</span>
                <span className="block text-mute-m">{w.kind === "sculpture" ? "Sculpture, " : ""}{dimensions(w)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
