"use client";

import { useState, useTransition } from "react";
import { setEnvironment } from "@/app/admin/musee/actions";
import { environments, type EnvironmentId } from "@/lib/museum/environments";
import { EnvironmentPicker } from "./EnvironmentPicker";

/** Applique un environnement à toutes les salles d'une exposition. */
export function EnvironmentForm({ expoId, current }: { expoId: string; current: EnvironmentId | null }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  return (
    <>
      <EnvironmentPicker value={current} disabled={pending} onPick={(id) => {
        if (!confirm(`Installer « ${environments[id].name} » dans toutes les salles ? Les couleurs, les sols et l'éclairage actuels seront remplacés. L'accrochage ne change pas.`)) return;
        start(async () => { const r = await setEnvironment(expoId, id); setNote(r.error ?? `« ${environments[id].name} » est installé dans toutes les salles.`); });
      }} />
      <p role="status" className="mt-4 min-h-5 text-sm font-semibold">{pending ? "Installation…" : note}</p>
    </>
  );
}
