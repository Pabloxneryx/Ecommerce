"use client";

import { useEffect, useRef, useState } from "react";
import { imageUrl, type Work } from "@/lib/museum/types";

const LEVELS = [1, 1.75, 3, 5];

/** Loupe plein écran : molette, boutons ou double-clic pour agrandir, glisser pour se déplacer. */
export function Zoom({ work, onClose }: { work: Work; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(0);
  const [fit, setFit] = useState<[number, number] | null>(null);
  const center = useRef<[number, number]>([0.5, 0.5]);

  useEffect(() => { dialog.current?.showModal(); }, []);

  const change = (next: number, at?: { x: number; y: number }) => {
    const n = Math.max(0, Math.min(LEVELS.length - 1, next));
    const el = box.current;
    if (!el || n === level) return;
    const r = el.getBoundingClientRect();
    const [x, y] = at ? [at.x - r.left, at.y - r.top] : [r.width / 2, r.height / 2];
    center.current = [(el.scrollLeft + x) / el.scrollWidth, (el.scrollTop + y) / el.scrollHeight];
    setLevel(n);
  };
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTo(center.current[0] * el.scrollWidth - el.clientWidth / 2, center.current[1] * el.scrollHeight - el.clientHeight / 2);
  }, [level]);

  const drag = useRef<[number, number] | null>(null);
  const wheel = useRef(0);
  return (
    <dialog ref={dialog} onClose={onClose} aria-label={`Loupe : ${work.title}`} className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0e0f11] text-white">
      <div
        ref={box}
        className="flex h-full w-full cursor-grab overflow-auto overscroll-contain [scrollbar-width:none] active:cursor-grabbing"
        onDoubleClick={(e) => change(level === 0 ? 2 : 0, { x: e.clientX, y: e.clientY })}
        onWheel={(e) => { const now = e.timeStamp; if (now - wheel.current < 160) return; wheel.current = now; change(level + (e.deltaY < 0 ? 1 : -1), { x: e.clientX, y: e.clientY }); }}
        onPointerDown={(e) => { if (e.pointerType === "mouse") { drag.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); } }}
        onPointerMove={(e) => { if (!drag.current) return; e.currentTarget.scrollBy(drag.current[0] - e.clientX, drag.current[1] - e.clientY); drag.current = [e.clientX, e.clientY]; }}
        onPointerUp={() => { drag.current = null; }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl(work.image)} alt={work.title} draggable={false}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            const k = Math.min((window.innerWidth * 0.94) / w, (window.innerHeight * 0.86) / h);
            setFit([w * k, h * k]);
          }}
          className="m-auto max-w-none shrink-0 select-none"
          style={fit ? { width: fit[0] * LEVELS[level], height: fit[1] * LEVELS[level] } : { opacity: 0 }}
        />
      </div>
      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-px">
        <button className="m-chip" onClick={() => change(level - 1)} disabled={level === 0} aria-label="Réduire">−</button>
        <button className="m-chip" onClick={() => change(level + 1)} disabled={level === LEVELS.length - 1} aria-label="Agrandir">+</button>
        <button className="m-chip" onClick={() => dialog.current?.close()}>Fermer la loupe</button>
      </div>
    </dialog>
  );
}
