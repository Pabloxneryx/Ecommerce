"use client";

import Image from "next/image";
import { useState } from "react";
import { presetOf, wallSkin, wallTone, type Decor } from "@/lib/museum/environments";
import { WALLS, floorNames, frameNames, lightingNames, wallColors, wallMaterials, wallNames, type FloorId, type FrameId, type LightingId, type Room, type WallId, type WallMaterialId, type Work } from "@/lib/museum/types";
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

/** Échantillon de matière photographiée. */
function Swatch({ src, name, on, onClick }: { src: string; name: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="group flex cursor-pointer flex-col text-left">
      <Image src={`/musee/matieres/vignettes/${src}.webp`} alt="" width={200} height={200} unoptimized className={`aspect-[100/78] w-full object-cover ${picked(on)}`} />
      <span className="mt-1.5 block text-xs leading-snug group-hover:text-signal">{name}</span>
    </button>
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
  const aim = (w: WallId) => { setFacing(w); onWall?.(w); };
  const side = target === "all" ? null : target;
  const skin = wallSkin(decor, side);
  const color = skin.paint;
  const paint = (c: string) => {
    if (side) return onChange({ wallColors: { ...decor.wallColors, [side]: c } });
    // Une matière brute ne se peint pas : « tous les murs » passe alors à l'enduit.
    onChange({ wallColor: c, wallColors: {}, ...(skin.paint === null && { wallMaterial: "platre" as const, wallMaterials: {} }) });
  };
  const cover = (m: WallMaterialId) => {
    if (!side) return onChange({ wallMaterial: m, wallMaterials: {}, ...(!wallMaterials[m].paint && { wallColors: {} }) });
    const colors = { ...decor.wallColors };
    if (!wallMaterials[m].paint) delete colors[side];
    onChange({ wallMaterials: { ...decor.wallMaterials, [side]: m }, wallColors: colors });
  };
  const drop = <T,>(o: Partial<Record<WallId, T>>) => (side ? Object.fromEntries(Object.entries(o).filter(([w]) => w !== side)) : {}) as Partial<Record<WallId, T>>;
  const own = side ? Boolean(decor.wallColors[side] || decor.wallMaterials[side]) : Object.keys(decor.wallColors).length + Object.keys(decor.wallMaterials).length > 0;

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div className="lg:order-2"><RoomPreview room={room} works={works} facing={wall ?? facing} onPick={onPick} className="lg:sticky lg:top-24" /></div>
      <div className="min-w-0 space-y-9">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Ambiance</legend>
          <EnvironmentPicker value={decor.environment} onPick={(id) => onChange(presetOf(id))} />
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Murs</legend>
          <div className="mt-3 flex flex-wrap gap-px" role="group" aria-label="Mur à habiller">
            {(["all", ...WALLS] as const).map((w) => (
              <button key={w} type="button" aria-pressed={target === w} onClick={() => { setTarget(w); if (w !== "all") aim(w); }} className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm ${target === w ? "bg-ink-m text-white" : "bg-white hover:text-signal"}`}>
                {w !== "all" && <span className="size-3 border border-black/25" style={{ background: wallTone(decor, w) }} />}
                {w === "all" ? "Tous les murs" : wallNames[w]}
              </button>
            ))}
          </div>
          <p className="mb-2.5 mt-5 text-xs font-semibold">Matière</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-x-3 gap-y-4">
            {(Object.keys(wallMaterials) as WallMaterialId[]).map((m) => <Swatch key={m} src={`mur-${m}`} name={wallMaterials[m].name} on={skin.material === m} onClick={() => cover(m)} />)}
          </div>
          <p className="mb-2.5 mt-5 text-xs font-semibold">Couleur</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {wallColors.map((c) => <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={color === c} onClick={() => paint(c)} className={`size-9 cursor-pointer border border-black/20 ${picked(color === c)}`} style={{ background: c }} />)}
            <label className="ml-1 flex cursor-pointer items-center gap-2 text-sm">Autre<input type="color" value={color ?? wallMaterials[skin.material].tone} onChange={(e) => paint(e.target.value)} className="h-9 w-12 cursor-pointer border border-line-m bg-white p-1" /></label>
          </div>
          <p className="mt-3 min-h-5 text-xs leading-relaxed text-mute-m">
            {skin.paint === null ? `${wallMaterials[skin.material].name} : cette matière garde sa teinte naturelle. Choisir une couleur remplace la matière par un enduit peint. ` : ""}
            {own ? <button type="button" onClick={() => onChange({ wallColors: drop(decor.wallColors), wallMaterials: drop(decor.wallMaterials) })} className="cursor-pointer font-semibold underline underline-offset-4 hover:text-signal">{side ? "Reprendre l'habillage de la salle" : "Même habillage partout"}</button>
              : side ? "" : "Choisissez un mur pour lui donner une matière ou une couleur différente."}
          </p>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Sol</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-x-3 gap-y-4">
            {(Object.keys(floorNames) as FloorId[]).map((f) => <Swatch key={f} src={f} name={floorNames[f]} on={decor.floor === f} onClick={() => onChange({ floor: f })} />)}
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
