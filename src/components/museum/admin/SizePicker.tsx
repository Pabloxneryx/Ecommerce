"use client";

import { roomSizes, type SizeId } from "@/lib/museum/types";

const meters = (n: number) => n.toLocaleString("fr-FR");

/** Formats de salle, dessinés à la même échelle avec un visiteur au milieu. */
export function SizePicker({ value, onPick, auto }: { value: SizeId | null; onPick: (id: SizeId | null) => void; /** Propose aussi une taille calculée d'après les œuvres. */ auto?: boolean }) {
  const cards = [...(auto ? [[null, { name: "Automatique", text: "Selon le nombre et la taille des œuvres" }] as const] : []), ...(Object.keys(roomSizes) as SizeId[]).map((k) => [k, roomSizes[k]] as const)];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]" role="group" aria-label="Taille de la salle">
      {cards.map(([id, s]) => (
        <button key={id ?? "auto"} type="button" aria-pressed={value === id} onClick={() => onPick(id)} className={`group flex cursor-pointer flex-col bg-white p-3 text-left ${value === id ? "outline-2 outline-signal" : ""}`}>
          <svg viewBox="0 0 34 24" className="mb-2 block h-20 w-full" aria-hidden="true">
            {"width" in s
              ? <><rect x={17 - s.depth / 2} y={12 - s.width / 2} width={s.depth} height={s.width} transform="scale(.94) translate(1.1 .8)" fill="#e3e6e4" stroke="currentColor" strokeWidth=".45" /><circle cx="17" cy="12" r=".55" fill="#1f45d6" /></>
              : <><rect x="7" y="6" width="20" height="12" fill="none" stroke="currentColor" strokeWidth=".45" strokeDasharray="1.4 1" /><path d="M12 12h10m-2.4-2.2L22 12l-2.4 2.2M14.4 9.8L12 12l2.4 2.2" fill="none" stroke="currentColor" strokeWidth=".6" /></>}
          </svg>
          <span className="text-sm font-semibold group-hover:text-signal">{s.name}</span>
          <span className="mt-0.5 text-xs leading-relaxed text-mute-m">{s.text}</span>
          {"width" in s && <span className="mt-1 text-xs tabular-nums text-mute-m">{meters(s.width)} × {meters(s.depth)} × {meters(s.height)} m</span>}
        </button>
      ))}
    </div>
  );
}
