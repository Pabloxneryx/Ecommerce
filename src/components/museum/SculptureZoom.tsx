"use client";

import { useEffect, useRef, useState } from "react";
import { modelUrl, type Work } from "@/lib/museum/types";
import type { SculptureViewer } from "./sculpture/viewer";

/** Examen plein écran d'une sculpture, à tourner et à approcher librement. */
export function SculptureZoom({ work, onClose }: { work: Work; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<SculptureViewer | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [{ SculptureViewer }, { loadSculpture }] = await Promise.all([import("./sculpture/viewer"), import("./sculpture/format")]);
        const mesh = await loadSculpture(modelUrl(work.model!));
        if (!live) return;
        viewer.current = new SculptureViewer(host.current!, "#1c1d20");
        await viewer.current.show(mesh, work.finish, work.heightCm / 100);
        if (live) setState("ready");
      } catch (e) {
        console.error(e);
        if (live) setState("failed");
      }
    })();
    return () => { live = false; viewer.current?.dispose(); viewer.current = null; };
  }, [work]);

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={`Examen de près : ${work.title}`} className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#1c1d20] text-white">
      <div ref={host} className="h-full w-full" />
      {state !== "ready" && <p role="status" className="absolute inset-0 grid place-items-center text-sm">{state === "loading" ? "Un instant…" : "La sculpture ne peut pas s'afficher."}</p>}
      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-px">
        <button className="m-chip" onClick={() => viewer.current?.zoom(1.25)} aria-label="Éloigner">−</button>
        <button className="m-chip" onClick={() => viewer.current?.zoom(0.8)} aria-label="Approcher">+</button>
        <button className="m-chip" onClick={() => dialog.current?.close()}>Fermer</button>
      </div>
    </dialog>
  );
}
