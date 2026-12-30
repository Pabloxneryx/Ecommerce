"use client";

import { useRef } from "react";
import { DOOR_WIDTH, PANEL, baseSize, clamp, floorConflicts, footprint, round, type Doors } from "@/lib/museum/layout";
import { wallTone } from "@/lib/museum/environments";
import { WALLS, baseTones, floorTones, imageUrl, type Room, type Statue, type WallId, type Work } from "@/lib/museum/types";

type Props = {
  room: Room; works: Record<string, Work>; doors: Doors; selected: string | null;
  onSelect: (id: string | null) => void;
  /** Déplacement en cours : remplace la sculpture sans créer d'étape d'annulation. */
  onDrag: (s: Statue) => void;
  onDrop: (before: Room) => void;
  /** Modification au clavier. */
  onNudge: (s: Statue) => void;
  onRemove: (id: string) => void;
  onWall: (w: WallId) => void;
};

/** Salle vue de dessus, mur du fond en haut. Les sculptures se déplacent à la souris, au doigt ou au clavier. */
export function FloorPlan({ room, works, doors, selected, onSelect, onDrag, onDrop, onNudge, onRemove, onWall }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ s: Statue; dx: number; dz: number; before: Room; moved: boolean } | null>(null);
  const bad = floorConflicts(room, works, doors);
  const { width: W, depth: D } = room;
  const u = Math.max(W, D) / 12; // épaisseurs et textes lisibles quelle que soit la taille

  const inside = (s: Statue): Statue => {
    const f = footprint(works[s.workId], s);
    const [hw, hd] = [(f.x1 - f.x0) / 2, (f.z1 - f.z0) / 2];
    return { ...s, x: round(clamp(s.x, Math.min(0, hw - W / 2), Math.max(0, W / 2 - hw))), z: round(clamp(s.z, Math.min(0, hd - D / 2), Math.max(0, D / 2 - hd))) };
  };
  const at = (e: React.PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  const place = (wall: WallId, x: number) => ({ N: [-W / 2 + x, -D / 2], S: [W / 2 - x, D / 2], W: [-W / 2, D / 2 - x], E: [W / 2, -D / 2 + x] })[wall];

  return (
    <svg
      ref={svg} viewBox={`${-W / 2 - 0.5 * u} ${-D / 2 - 0.5 * u} ${W + u} ${D + 1.35 * u}`} className="block max-h-[70vh] w-full touch-none select-none bg-[#cfd3d1]" role="group" aria-label="Plan de la salle, vue de dessus"
      onPointerDown={(e) => { if ((e.target as Element).hasAttribute("data-floor")) onSelect(null); }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const p = at(e);
        let [x, z] = [p.x + d.dx, p.y + d.dz];
        // Aimantation sur les axes de la salle.
        if (Math.abs(x) < 0.02 * W) x = 0;
        if (Math.abs(z) < 0.02 * D) z = 0;
        d.moved = true;
        d.s = inside({ ...d.s, x, z });
        onDrag(d.s);
      }}
      onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.moved) onDrop(d.before); }}
      onPointerCancel={() => { const d = drag.current; drag.current = null; if (d?.moved) onDrop(d.before); }}
    >
      <rect data-floor="" x={-W / 2} y={-D / 2} width={W} height={D} fill={floorTones[room.floor]} />
      <g className="pointer-events-none" stroke="#000" opacity=".12" strokeWidth={0.012 * u}>
        {Array.from({ length: Math.floor(W / 2) * 2 + 1 }, (_, i) => <line key={`x${i}`} x1={i - Math.floor(W / 2)} x2={i - Math.floor(W / 2)} y1={-D / 2} y2={D / 2} />)}
        {Array.from({ length: Math.floor(D / 2) * 2 + 1 }, (_, i) => <line key={`z${i}`} y1={i - Math.floor(D / 2)} y2={i - Math.floor(D / 2)} x1={-W / 2} x2={W / 2} />)}
      </g>
      {WALLS.map((w) => {
        const t = 0.2 * u;
        const r = { N: [-W / 2 - t, -D / 2 - t, W + 2 * t, t], S: [-W / 2 - t, D / 2, W + 2 * t, t], W: [-W / 2 - t, -D / 2, t, D], E: [W / 2, -D / 2, t, D] }[w];
        const [ox, oz] = { N: [0, -0.5], S: [0, 0.5], W: [-0.5, 0], E: [0.5, 0] }[w];
        const side = w === "N" || w === "S";
        const length = (l: number, d: number) => (side ? { width: l, height: d } : { width: d, height: l });
        const mark = (x: number, l: number, fill: string, key: string) => { const [cx, cz] = place(w, x); const s = length(l, 0.09 * u); return <rect key={key} x={cx - s.width / 2 - ox * 0.09 * u} y={cz - s.height / 2 - oz * 0.09 * u} {...s} fill={fill} />; };
        return (
          <g key={w} onClick={() => onWall(w)} className="cursor-pointer">
            <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill={wallTone(room, w)} stroke="#15181b" strokeWidth={0.02 * u} />
            {((w === "N" && doors.north) || (w === "S" && doors.south)) && <rect x={-DOOR_WIDTH / 2} y={r[1]} width={DOOR_WIDTH} height={t} fill="#15181b" />}
            {room.placements.filter((p) => p.wall === w && works[p.workId]).map((p) => mark(p.x, works[p.workId].widthCm / 100, "#15181b", p.workId))}
            {room.panelWall === w && mark(room.panelX, PANEL.width, "#fff", "panel")}
          </g>
        );
      })}
      {doors.north && <Way y={-D / 2 + 0.6} />}
      {doors.south && <Way y={D / 2 - 0.6} />}
      {room.sculptures.filter((s) => works[s.workId]).map((s) => {
        const work = works[s.workId];
        const { w, d } = baseSize(work, s.base);
        const on = selected === s.workId;
        const mark = bad.has(s.workId) ? "#c81e1e" : on ? "#1f45d6" : "#15181b";
        const r = Math.min(w, d) * 0.46;
        return (
          <g
            key={s.workId} transform={`translate(${s.x} ${s.z})`} tabIndex={0} role="button" aria-label={`${work.title}, sculpture`} aria-pressed={on} className="cursor-grab outline-none"
            onFocus={() => onSelect(s.workId)}
            onPointerDown={(e) => { const p = at(e); drag.current = { s, dx: s.x - p.x, dz: s.z - p.y, before: room, moved: false }; svg.current!.setPointerCapture(e.pointerId); onSelect(s.workId); }}
            onKeyDown={(e) => {
              const k = e.shiftKey ? 0.05 : 0.25;
              const go = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
              if (go) { e.preventDefault(); onNudge(inside({ ...s, x: s.x + go[0], z: s.z + go[1] })); }
              if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); onRemove(s.workId); }
            }}
          >
            {/* Zone de prise confortable pour les petites pièces. */}
            <circle r={Math.max(Math.hypot(w, d) / 2, 0.32 * u)} fill="transparent" />
            <g transform={`rotate(${-s.turn})`}>
              <path d={`M0 ${d / 2 + 0.34 * u}l${-0.16 * u} ${-0.2 * u}h${0.32 * u}z`} fill={mark} />
              {s.base === "colonne" ? <circle r={w / 2} fill={baseTones.colonne} stroke={mark} strokeWidth={(on || bad.has(s.workId) ? 0.05 : 0.02) * u} /> : <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={s.base === "aucun" ? "#fff" : baseTones[s.base]} fillOpacity={s.base === "aucun" ? 0.4 : 1} stroke={mark} strokeWidth={(on || bad.has(s.workId) ? 0.05 : 0.02) * u} />}
            </g>
            <clipPath id={`rond-${s.workId}`}><circle r={r} /></clipPath>
            <image href={imageUrl(work.image, "small")} x={-r} y={-r} width={2 * r} height={2 * r} preserveAspectRatio="xMidYMid slice" clipPath={`url(#rond-${s.workId})`} className="pointer-events-none" />
          </g>
        );
      })}
      <text x="0" y={D / 2 + 0.68 * u} textAnchor="middle" fontSize={0.3 * u} fill="#15181b" className="pointer-events-none">Mur d&apos;entrée</text>
    </svg>
  );
}

function Way({ y }: { y: number }) {
  return <rect x={-DOOR_WIDTH / 2} y={y - 0.6} width={DOOR_WIDTH} height="1.2" fill="#fff" opacity=".3" className="pointer-events-none" />;
}
