"use client";

import type { Ref } from "react";
import { DOOR_WIDTH } from "@/lib/museum/layout";
import type { Exhibition } from "@/lib/museum/types";
import { spans } from "./plan-geometry";

/** Plan de l'enfilade, entrée en bas. Le repère du visiteur est déplacé directement par la scène. */
export function Plan({ expo, current, onRoom, marker }: { expo: Exhibition; current: number; onRoom: (i: number) => void; marker: Ref<SVGGElement> }) {
  const list = spans(expo.rooms);
  const width = Math.max(...list.map((s) => s.w)) + 1;
  const end = list[list.length - 1].zN - 0.5;
  return (
    <svg viewBox={`${-width / 2} ${end} ${width} ${0.5 - end}`} className="max-h-[42vh] w-full" role="group" aria-label="Plan de l'exposition">
      {list.map((s, i) => (
        <g key={expo.rooms[i].id} onClick={() => onRoom(i)} className="group cursor-pointer outline-none!" role="button" aria-label={`Aller à : ${expo.rooms[i].name}`} tabIndex={0}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onRoom(i); } }}>
          <rect x={-s.w / 2} y={s.zN} width={s.w} height={s.zS - s.zN} fill={i === current ? "#fff" : "#e3e6e4"} className="stroke-ink-m [stroke-width:.18] group-focus-visible:stroke-signal group-focus-visible:[stroke-width:.45]" />
          {i > 0 && <rect x={-DOOR_WIDTH / 2} y={s.zS - 0.15} width={DOOR_WIDTH} height=".8" fill="#fff" />}
          {expo.rooms[i].sculptures.map((x) => <circle key={x.workId} cx={x.x} cy={(s.zS + s.zN) / 2 + x.z} r=".38" fill="#15181b" opacity=".35" />)}
          <text x="0" y={(s.zS + s.zN) / 2 + 0.6} textAnchor="middle" fontSize="1.9" fontWeight="600" fill="#15181b" opacity={i === current ? 0.9 : 0.5}>{i + 1}</text>
        </g>
      ))}
      <g ref={marker} className="pointer-events-none">
        <path d="M0 0L-1.1 -2.2A2.5 2.5 0 0 1 1.1 -2.2Z" fill="#1f45d6" opacity=".25" />
        <circle r=".42" fill="#1f45d6" stroke="#fff" strokeWidth=".14" />
      </g>
    </svg>
  );
}
