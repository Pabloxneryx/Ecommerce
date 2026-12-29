"use client";

import { useMemo, useState, useTransition } from "react";
import { setDecor } from "@/app/admin/musee/actions";
import { applyDecor, decorOf, type Decor } from "@/lib/museum/environments";
import type { Room, Work } from "@/lib/museum/types";
import { DecorPicker } from "./DecorPicker";

/** Règle le décor de toutes les salles d'une exposition. Seuls les réglages modifiés sont appliqués. */
export function DecorForm({ expoId, room, count, works }: { expoId: string; room: Room; count: number; works: Record<string, Work> }) {
  const [patch, setPatch] = useState<Partial<Decor>>({});
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const shown = useMemo(() => applyDecor(room, patch), [room, patch]);
  const changed = Object.keys(patch).length > 0;
  const save = () => start(async () => {
    try {
      const r = await setDecor(expoId, patch);
      if (r.error) return setNote(r.error);
      setPatch({});
      setNote(count > 1 ? `Le décor est appliqué aux ${count} salles.` : "Le décor est appliqué.");
    } catch {
      setNote("L'enregistrement a échoué. Vérifiez votre connexion, puis réessayez.");
    }
  });
  return (
    <>
      <DecorPicker decor={decorOf(shown)} room={shown} works={works} onChange={(p) => { setNote(""); setPatch((old) => ({ ...old, ...p })); }} />
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button type="button" className="m-btn" disabled={!changed || pending} onClick={save}>{pending ? "Enregistrement…" : count > 1 ? `Appliquer aux ${count} salles` : "Appliquer à la salle"}</button>
        <button type="button" className="m-btn-line" disabled={!changed || pending} onClick={() => setPatch({})}>Annuler</button>
        <p role="status" className="text-sm font-semibold">{note}</p>
      </div>
    </>
  );
}
