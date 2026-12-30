"use client";

import { useState, useTransition } from "react";
import { composeExhibition } from "@/app/admin/musee/actions";
import { imageUrl, roomSizes, type SizeId, type Work } from "@/lib/museum/types";

/** Choix des œuvres puis création automatique des salles. L'ordre des clics est l'ordre de visite. */
export function Composer({ expoId, works, initial, hasHanging, format }: { /** Format choisi à la création. */ format: SizeId | ""; expoId: string; works: Work[]; initial: string[]; hasHanging: boolean }) {
  const [picked, setPicked] = useState(initial);
  const [q, setQ] = useState("");
  const [size, setSize] = useState<string>(format);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const needle = q.trim().toLowerCase();
  const list = works.filter((w) => !needle || `${w.title} ${w.artistName ?? ""} ${w.year}`.toLowerCase().includes(needle));
  const toggle = (id: string) => { setDone(false); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); };
  const run = () => {
    if (hasHanging && !window.confirm("Les salles actuelles, leurs textes et leur accrochage seront remplacés. Continuer ?")) return;
    start(async () => { await composeExhibition(expoId, picked, size); setDone(true); });
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une œuvre" className="m-input max-w-xs" />
        <button type="button" className="m-btn-line" onClick={() => { setDone(false); setPicked((p) => [...new Set([...p, ...list.map((w) => w.id)])]); }}>Tout choisir</button>
        <button type="button" className="m-btn-line" onClick={() => { setDone(false); setPicked([]); }} disabled={!picked.length}>Tout retirer</button>
      </div>
      <ul className="mt-5 grid max-h-[30rem] grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-5 lg:grid-cols-8">
        {list.map((w) => {
          const n = picked.indexOf(w.id);
          return (
            <li key={w.id}>
              <button type="button" aria-pressed={n >= 0} onClick={() => toggle(w.id)} className={`relative block w-full cursor-pointer bg-white text-left text-xs ${n >= 0 ? "outline-2 outline-signal" : "outline outline-line-m"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(w.image, "small")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                {n >= 0 && <span className="absolute left-0 top-0 min-w-6 bg-signal px-1.5 py-0.5 text-center font-semibold tabular-nums text-white">{n + 1}</span>}
                <span className="block truncate px-2 py-1.5">{w.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2.5 text-sm font-semibold">Taille des salles
          <select value={size} onChange={(e) => setSize(e.target.value)} className="m-input w-auto font-normal">
            <option value="">Automatique</option>
            {(Object.keys(roomSizes) as SizeId[]).map((s) => <option key={s} value={s}>{roomSizes[s].name}</option>)}
          </select>
        </label>
        <button type="button" className="m-btn" disabled={pending || !picked.length} onClick={run}>{pending ? "Accrochage…" : `Créer les salles avec ${picked.length} œuvre${picked.length > 1 ? "s" : ""}`}</button>
        <p role="status" className="text-sm text-mute-m">{done && !pending ? "Les salles sont prêtes." : ""}</p>
      </div>
    </div>
  );
}
