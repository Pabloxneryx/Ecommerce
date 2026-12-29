"use client";

import { useEffect, useRef, useState } from "react";
import type { Room, WallId, Work } from "@/lib/museum/types";
import type { MuseumEngine } from "../engine";

type Props = { room: Room; works: Record<string, Work>; facing: WallId; onPick?: (workId: string) => void; className?: string };

/**
 * Salle en 3D, reconstruite à chaque réglage sans rien enregistrer.
 * L'ancienne vue reste affichée pendant que la nouvelle se prépare.
 */
export function RoomPreview({ room, works, facing, onPick, className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<MuseumEngine | null>(null);
  const layer = useRef<HTMLElement | null>(null);
  const aim = useRef(facing);
  const pick = useRef(onPick);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => { pick.current = onPick; }, [onPick]);

  // Le moteur 3D n'est chargé que si l'aperçu arrive à l'écran.
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); o.disconnect(); } }, { rootMargin: "200px" });
    o.observe(host.current!);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let live = true;
    let next: MuseumEngine | null = null;
    const el = document.createElement("div");
    el.className = "absolute inset-0";
    el.style.visibility = "hidden";
    const timer = setTimeout(async () => {
      setState("loading");
      try {
        const { MuseumEngine } = await import("../engine");
        if (!live) return;
        host.current!.appendChild(el);
        const nothing = () => {};
        const made = new MuseumEngine(el, { id: "", slug: "", kind: "selection", artistId: null, title: "", subtitle: "", intro: "", published: false, rooms: [room], works }, {
          onRoom: nothing, onMove: nothing, onManual: nothing, onProgress: nothing,
          onPick: (i) => pick.current?.(made.stops[i].work.id),
        }, getComputedStyle(host.current!).fontFamily, 0, false);
        next = made;
        await made.open();
        if (!live) return;
        if (engine.current) made.view = engine.current.view; else made.face(aim.current, true);
        // Deux images de marge : la nouvelle salle est dessinée avant de remplacer l'ancienne.
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        if (!live) return;
        engine.current?.dispose();
        layer.current?.remove();
        el.style.visibility = "";
        engine.current = made;
        layer.current = el;
        next = null;
        setState("ready");
      } catch (e) {
        console.error(e);
        if (live) setState("failed");
      }
    }, engine.current ? 350 : 0);
    return () => { live = false; clearTimeout(timer); if (next) { next.dispose(); el.remove(); } };
  }, [room, works, visible]);

  useEffect(() => { aim.current = facing; engine.current?.face(facing); }, [facing]);
  useEffect(() => () => { engine.current?.dispose(); engine.current = null; layer.current?.remove(); layer.current = null; }, []);

  return (
    <div className={className}>
      <div ref={host} role="img" aria-label="Aperçu de la salle en 3D" className="relative aspect-[4/3] w-full overflow-hidden bg-[#1b1d20]">
        {state === "failed" && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">Votre navigateur n&apos;affiche pas la 3D. Les réglages restent utilisables.</p>}
      </div>
      <p className="mt-2 flex justify-between gap-4 text-xs text-mute-m"><span>Glissez pour regarder autour, cliquez au sol pour avancer.</span><span role="status" className="shrink-0 font-semibold">{state === "loading" ? "Mise à jour…" : ""}</span></p>
    </div>
  );
}
