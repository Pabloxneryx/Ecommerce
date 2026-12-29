"use client";

import Image from "next/image";
import { useState } from "react";
import { environments, presetOf, wallTone, type Decor } from "@/lib/museum/environments";
import { WALLS, floorNames, frameNames, lightingNames, wallColors, wallNames, type FloorId, type FrameId, type LightingId, type Room, type WallId, type Work } from "@/lib/museum/types";
import { FrameShape } from "../FrameShape";
import { EnvironmentPicker } from "./EnvironmentPicker";
import { RoomPreview } from "./RoomPreview";

const picked = (on: boolean) => (on ? "outline-2 outline-offset-2 outline-signal" : "");

export function FramePicker({ value, onPick, legend = "Cadre des œuvres", hint }: { value: FrameId; onPick: (f: FrameId) => void; legend?: string; hint?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      {hint && <p className="mt-1 text-xs text-mute-m">{hint}</p>}
      <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-x-3 gap-y-4">
        {(Object.keys(frameNames) as FrameId[]).map((f) => (
          <button key={f} type="button" aria-pressed={value === f} onClick={() => onPick(f)} className="group flex cursor-pointer flex-col text-left">
            <span className={`block w-full bg-[#dfe1de] ${picked(value === f)}`}>
              <svg viewBox="0 0 100 78" className="block w-full" aria-hidden="true">
                <FrameShape x={27} y={23} w={46} h={32} f={{ aucun: 0, passe: 14, baroque: 13, or: 9, argent: 9 }[f as string] ?? 6} frame={f} />
                <rect x={27} y={23} width={46} height={32} fill="#9fb4bd" /><path d="M27 55V45q12-9 22-3t24-5v18z" fill="#5f7561" />
              </svg>
            </span>
            <span className="mt-1.5 block text-xs leading-snug group-hover:text-signal">{frameNames[f]}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

type Props = {
  decor: Decor;
  /** Reçoit uniquement ce qui a changé. */
  onChange: (patch: Partial<Decor>) => void;
  /** Salle montrée dans l'aperçu, décor compris. */
  room: Room;
  works: Record<string, Work>;
  /** Mur en cours dans l'éditeur de salle. */
  wall?: WallId;
  onWall?: (wall: WallId) => void;
  onPick?: (workId: string) => void;
};

/** Environnement, couleurs, sol, lumière et cadres, avec l'aperçu en 3D. */
export function DecorPicker({ decor, onChange, room, works, wall, onWall, onPick }: Props) {
  const [target, setTarget] = useState<WallId | "all">("all");
  const [facing, setFacing] = useState<WallId>("N");
  const raw = environments[decor.environment].tone;
  const aim = (w: WallId) => { setFacing(w); onWall?.(w); };
  const color = target === "all" ? (raw ? null : decor.wallColor) : wallTone(decor, target);
  const paint = (c: string) => {
    if (target !== "all") return onChange({ wallColors: { ...decor.wallColors, [target]: c } });
    // « Tous les murs » sur une matière brute : chaque mur est peint, puisque la salle n'a pas de couleur propre.
    onChange(raw ? { wallColors: Object.fromEntries(WALLS.map((w) => [w, c])) } : { wallColor: c, wallColors: {} });
  };
  const unpaint = () => {
    if (target === "all") return onChange({ wallColors: {} });
    onChange({ wallColors: Object.fromEntries(Object.entries(decor.wallColors).filter(([w]) => w !== target)) });
  };
  const painted = target === "all" ? Object.keys(decor.wallColors).length > 0 : Boolean(decor.wallColors[target]);
  const material = environments[decor.environment].wall === "brique" ? "la brique" : "le béton";

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div className="lg:order-2"><RoomPreview room={room} works={works} facing={wall ?? facing} onPick={onPick} className="lg:sticky lg:top-24" /></div>
      <div className="min-w-0 space-y-9">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Ambiance</legend>
          <EnvironmentPicker value={decor.environment} onPick={(id) => onChange(presetOf(id))} />
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Couleur des murs</legend>
          <div className="mt-3 flex flex-wrap gap-px" role="group" aria-label="Mur à peindre">
            {(["all", ...WALLS] as const).map((w) => (
              <button key={w} type="button" aria-pressed={target === w} onClick={() => { setTarget(w); if (w !== "all") aim(w); }} className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm ${target === w ? "bg-ink-m text-white" : "bg-white hover:text-signal"}`}>
                {w !== "all" && <span className="size-3 border border-black/25" style={{ background: wallTone(decor, w) }} />}
                {w === "all" ? "Tous les murs" : wallNames[w]}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {wallColors.map((c) => <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={color === c} onClick={() => paint(c)} className={`size-9 cursor-pointer border border-black/20 ${picked(color === c)}`} style={{ background: c }} />)}
            <label className="ml-1 flex cursor-pointer items-center gap-2 text-sm">Autre<input type="color" value={color ?? raw ?? "#ffffff"} onChange={(e) => paint(e.target.value)} className="h-9 w-12 cursor-pointer border border-line-m bg-white p-1" /></label>
          </div>
          <p className="mt-3 min-h-5 text-xs leading-relaxed text-mute-m">
            {painted
              ? <button type="button" onClick={unpaint} className="cursor-pointer font-semibold underline underline-offset-4 hover:text-signal">{raw ? `Retrouver ${material}` : target === "all" ? "Même couleur partout" : "Reprendre la couleur de la salle"}</button>
              : raw ? `Ce décor montre ${material}. Choisissez une couleur pour peindre un mur.` : target === "all" ? "Choisissez un mur pour lui donner une couleur différente." : ""}
          </p>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Sol</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-x-3 gap-y-4">
            {(Object.keys(floorNames) as FloorId[]).map((f) => (
              <button key={f} type="button" aria-pressed={decor.floor === f} onClick={() => onChange({ floor: f })} className="group flex cursor-pointer flex-col text-left">
                <Image src={`/musee/matieres/vignettes/${f}.webp`} alt="" width={200} height={200} unoptimized className={`aspect-[100/78] w-full object-cover ${picked(decor.floor === f)}`} />
                <span className="mt-1.5 block text-xs leading-snug group-hover:text-signal">{floorNames[f]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <FramePicker value={decor.frame} onPick={(frame) => onChange({ frame })} hint="S'applique à toutes les œuvres. Vous pouvez ensuite changer le cadre d'une seule œuvre." />

        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Lumière</legend>
          <div className="flex flex-wrap gap-px">
            {(Object.keys(lightingNames) as LightingId[]).map((l) => <button key={l} type="button" aria-pressed={decor.lighting === l} onClick={() => onChange({ lighting: l })} className={`cursor-pointer px-4 py-2.5 text-sm ${decor.lighting === l ? "bg-ink-m text-white" : "bg-white hover:text-signal"}`}>{lightingNames[l]}</button>)}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
