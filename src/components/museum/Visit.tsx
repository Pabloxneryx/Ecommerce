"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { tour } from "@/lib/museum/layout";
import { dimensions, type Exhibition } from "@/lib/museum/types";
import type { MuseumEngine } from "./engine";
import { Plan } from "./Plan";
import { SculptureZoom } from "./SculptureZoom";
import { Zoom } from "./Zoom";

const PAUSE = 13_000; // temps passé devant chaque œuvre en visite guidée

export function Visit({ expo, exitHref, start = 0 }: { expo: Exhibition; exitHref: string; start?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<MuseumEngine | null>(null);
  const marker = useRef<SVGGElement>(null);
  const panel = useRef<HTMLElement>(null);
  const stops = useMemo(() => tour(expo), [expo]);

  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [progress, setProgress] = useState(0);
  const [intro, setIntro] = useState(true);
  const [room, setRoom] = useState(start);
  const [stop, setStop] = useState<number | null>(null);
  const [open, setOpen] = useState<"plan" | "list" | null>(null);
  const [auto, setAuto] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [photo, setPhoto] = useState<number | null>(null);
  const [photoOn, setPhotoOn] = useState(true);

  useEffect(() => {
    let live = true;
    const el = host.current!;
    (async () => {
      try {
        const font = getComputedStyle(el).fontFamily;
        // Une police absente ne doit pas empêcher la visite : le navigateur prendra la suivante.
        const fonts = Promise.allSettled([400, 600].map((w) => document.fonts.load(`${w} 20px ${font}`)));
        const [{ MuseumEngine }] = await Promise.all([import("./engine"), fonts]);
        if (!live) return;
        const e = new MuseumEngine(el, expo, {
          onRoom: setRoom,
          onPick: (i) => { setAuto(false); setStop(i); setIntro(false); },
          onMove: (x, z, yaw) => marker.current?.setAttribute("transform", `translate(${x} ${z}) rotate(${(-yaw * 180) / Math.PI})`),
          onManual: () => { setAuto(false); setStop(null); setIntro(false); },
          onProgress: (n, total) => setProgress(total ? n / total : 1),
          onPhoto: (p, on) => { setPhoto(p === null ? null : Math.round(p * 20) / 20); if (on !== undefined) setPhotoOn(on); },
        }, font, start);
        engine.current = e;
        await e.open();
        if (!live) return;
        setStatus("ready");
      } catch (err) {
        console.error(err);
        if (live) setStatus("failed");
      }
    })();
    return () => { live = false; engine.current?.dispose(); engine.current = null; };
  }, [expo, start]);

  // Le panneau occupe la droite (ordinateur) ou le bas (téléphone) : la caméra recentre l'œuvre dans l'espace restant.
  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    if (stop === null) return e.release();
    const r = panel.current!.getBoundingClientRect();
    if (window.innerWidth >= 768) e.setInset(r.width, 0); else e.setInset(0, r.height);
    e.goToStop(stop);
  }, [stop, status]);

  useEffect(() => { if (open === "plan") engine.current?.refresh(); }, [open]);

  const go = useCallback((delta: number) => {
    setIntro(false);
    setStop((s) => {
      if (s !== null) return (s + delta + stops.length) % stops.length;
      const here = stops.findIndex((t) => t.room === room);
      if (here < 0) return 0;
      return delta > 0 ? here : (here - 1 + stops.length) % stops.length;
    });
  }, [stops, room]);

  useEffect(() => {
    if (!auto || zoom || stop === null) return;
    const t = setTimeout(() => (stop === stops.length - 1 ? setAuto(false) : go(1)), PAUSE);
    return () => clearTimeout(t);
  }, [auto, stop, zoom, go, stops.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || zoom) return;
      setAuto(false);
      if (open) setOpen(null); else setStop(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom, open]);

  const guided = () => { setIntro(false); setOpen(null); setAuto(true); setStop((s) => s ?? 0); };
  const toRoom = (i: number) => { setAuto(false); setIntro(false); setStop(null); engine.current?.goToRoom(i); if (window.innerWidth < 768) setOpen(null); };
  const work = stop === null ? null : stops[stop].work;
  const toggle = (k: "plan" | "list") => setOpen((o) => (o === k ? null : k));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#1b1d20] text-ink-m">
      <div ref={host} className="absolute inset-0" />

      {status === "failed" && (
        <div className="absolute inset-0 grid place-items-center p-6">
          <div className="max-w-md bg-white p-8">
            <h1 className="m-title text-3xl">La salle ne peut pas s&apos;ouvrir ici</h1>
            <p className="mt-3 leading-relaxed">Votre navigateur n&apos;affiche pas la 3D. Toutes les œuvres restent visibles sur la page de l&apos;exposition.</p>
            <Link href={exitHref} className="m-btn mt-6">Voir les œuvres</Link>
          </div>
        </div>
      )}

      {/* Barre haute */}
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto flex min-w-0 items-stretch bg-white">
          <Link href={exitHref} className="grid w-12 shrink-0 place-items-center border-r border-line-m hover:bg-plaster" aria-label="Quitter la visite">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </Link>
          <div className="min-w-0 px-3.5 py-2">
            <p className="truncate text-xs text-mute-m">{expo.title}</p>
            <p className="truncate text-sm font-semibold" aria-live="polite">{expo.rooms[room] ? `${room + 1}. ${expo.rooms[room].name}` : ""}</p>
          </div>
        </div>
        <div className="pointer-events-auto flex shrink-0 gap-px">
          {photo !== null && (
            <button className="m-chip relative" aria-pressed={photoOn} title="À l'arrêt, l'image est recalculée avec une lumière physique" onClick={() => { engine.current?.setPhoto(!photoOn); setPhotoOn(!photoOn); }}>
              Rendu photo<span className="hidden sm:inline">{photoOn ? "" : " coupé"}</span>
              {photoOn && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-signal transition-transform duration-300" style={{ transform: `scaleX(${photo})` }} />}
            </button>
          )}
          <button className="m-chip" aria-expanded={open === "plan"} onClick={() => toggle("plan")}>Plan</button>
          <button className="m-chip" aria-expanded={open === "list"} onClick={() => toggle("list")}>Œuvres</button>
        </div>
      </header>

      {open && (
        <div data-keys="off" className="absolute right-3 top-[4.25rem] z-20 max-h-[calc(100dvh-9rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto bg-white p-4 shadow-2xl sm:right-4">
          {open === "plan" ? (
            <>
              <Plan expo={expo} current={room} onRoom={toRoom} marker={marker} />
              <ol className="mt-4 border-t border-line-m pt-2 text-sm">
                {expo.rooms.map((r, i) => (
                  <li key={r.id}><button onClick={() => toRoom(i)} className={`flex w-full gap-3 py-1.5 text-left hover:text-signal ${i === room ? "font-semibold" : ""}`}><span className="tabular-nums">{i + 1}</span>{r.name}</button></li>
                ))}
              </ol>
            </>
          ) : (
            <ol className="text-sm">
              {stops.map((s, i) => (
                <li key={`${s.room}-${s.work.id}`}>
                  {(i === 0 || stops[i - 1].room !== s.room) && <p className="mb-1 mt-3 font-semibold first:mt-0">{s.room + 1}. {expo.rooms[s.room].name}</p>}
                  <button onClick={() => { setAuto(false); setIntro(false); setStop(i); setOpen(null); }} className={`block w-full py-1.5 text-left leading-snug hover:text-signal ${i === stop ? "text-signal" : ""}`}>
                    {s.work.title}<span className="block text-xs text-mute-m">{[s.work.artistName, s.work.year].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {/* Accueil */}
      {intro && status !== "failed" && (
        <section className="m-sheet absolute bottom-0 left-0 max-h-[75dvh] w-full overflow-y-auto p-6 sm:bottom-4 sm:left-4 sm:w-[25rem] sm:p-7">
          <h1 className="m-title text-3xl">{expo.title}</h1>
          <dl className="mt-4 space-y-1.5 text-sm leading-relaxed">
            <div><dt className="inline font-semibold">Avancer : </dt><dd className="inline">cliquez sur le sol<span className="hidden sm:inline">, ou utilisez les flèches ou ZQSD</span>.</dd></div>
            <div><dt className="inline font-semibold">Regarder : </dt><dd className="inline">faites glisser l&apos;image.</dd></div>
            <div><dt className="inline font-semibold">S&apos;approcher : </dt><dd className="inline">cliquez sur une œuvre.</dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="m-btn" disabled={status !== "ready"} onClick={() => setIntro(false)}>Visiter librement</button>
            {stops.length > 0 && <button className="m-btn-line" disabled={status !== "ready"} onClick={guided}>Suivre la visite guidée</button>}
          </div>
          <div className="mt-5 h-0.5 bg-line-m" role="progressbar" aria-label="Préparation des salles" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full origin-left bg-signal transition-transform duration-500" style={{ transform: `scaleX(${progress})`, opacity: progress === 1 ? 0 : 1 }} />
          </div>
        </section>
      )}

      {/* Cartel développé */}
      {work && (
        <aside ref={panel} className="m-sheet absolute inset-x-0 bottom-0 flex max-h-[46dvh] flex-col md:inset-x-auto md:inset-y-0 md:right-0 md:max-h-none md:w-[23rem]" aria-label="Fiche de l'œuvre">
          <div className="flex-1 overflow-y-auto p-5 md:p-8 md:pt-24" aria-live="polite">
            {work.artistName && <p className="text-sm">{work.artistName}</p>}
            <h2 className="m-title mt-1 text-2xl md:text-3xl">{work.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-mute-m">{[work.year, work.technique, dimensions(work)].filter(Boolean).map((l) => <span key={l} className="block">{l}</span>)}</p>
            {work.description && <p className="mt-4 whitespace-pre-line leading-relaxed">{work.description}</p>}
            {work.credit && <p className="mt-4 text-xs text-mute-m">{work.credit}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              {work.kind === "sculpture" ? (
                <>
                  <button className="m-btn-line" onClick={() => { setAuto(false); engine.current?.circle(stop!); }}>Tourner autour</button>
                  {work.model && <button className="m-btn-line" onClick={() => { setAuto(false); setZoom(true); }}>Examiner de près</button>}
                </>
              ) : <button className="m-btn-line" onClick={() => setZoom(true)}>Regarder à la loupe</button>}
            </div>
          </div>
          <div className="flex shrink-0 items-stretch border-t border-line-m text-sm">
            <button className="px-5 py-3.5 hover:bg-plaster" onClick={() => { setAuto(false); go(-1); }} aria-label="Œuvre précédente">←</button>
            <button className="flex-1 border-x border-line-m px-3 hover:bg-plaster" onClick={() => (auto ? setAuto(false) : guided())}>{auto ? "Mettre en pause" : "Visite guidée"} <span className="tabular-nums text-mute-m">{stop! + 1}/{stops.length}</span></button>
            <button className="px-5 py-3.5 hover:bg-plaster" onClick={() => { setAuto(false); go(1); }} aria-label="Œuvre suivante">→</button>
            <button className="border-l border-line-m px-4 hover:bg-plaster" onClick={() => { setAuto(false); setStop(null); }}>Fermer</button>
          </div>
        </aside>
      )}

      {!work && !intro && status === "ready" && stops.length > 0 && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-px">
          <button className="m-chip" onClick={() => go(-1)} aria-label="Œuvre précédente">←</button>
          <button className="m-chip" onClick={guided}>Visite guidée</button>
          <button className="m-chip" onClick={() => go(1)} aria-label="Œuvre suivante">→</button>
        </div>
      )}
      {zoom && work && (work.kind === "sculpture" ? <SculptureZoom work={work} onClose={() => setZoom(false)} /> : <Zoom work={work} onClose={() => setZoom(false)} />)}
    </div>
  );
}
