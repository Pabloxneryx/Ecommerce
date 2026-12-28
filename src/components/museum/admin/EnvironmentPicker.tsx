"use client";

import Image from "next/image";
import { environmentIds, environments, type EnvironmentId } from "@/lib/museum/environments";

/** Choix d'un environnement, avec une vue réelle de chaque salle. */
export function EnvironmentPicker({ value, onPick, disabled }: { value: EnvironmentId | null; onPick: (id: EnvironmentId) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-5">
      {environmentIds.map((id) => (
        <button key={id} type="button" aria-pressed={value === id} disabled={disabled} onClick={() => onPick(id)} className="group flex cursor-pointer flex-col text-left disabled:cursor-wait disabled:opacity-60">
          <span className={`block w-full outline-offset-2 ${value === id ? "outline-2 outline-signal" : ""}`}>
            <Image src={`/musee/environnements/${id}.webp`} alt="" width={640} height={400} sizes="(min-width: 1280px) 220px, 45vw" className="aspect-[8/5] w-full object-cover" />
          </span>
          <span className="mt-2.5 block text-sm font-semibold group-hover:text-signal">{environments[id].name}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-mute-m">{environments[id].text}</span>
        </button>
      ))}
    </div>
  );
}
