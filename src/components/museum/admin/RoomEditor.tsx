"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveRoom } from "@/app/admin/musee/actions";
import { applyEnvironment, environments, wallTone } from "@/lib/museum/environments";
import { DOOR_HEIGHT, DOOR_WIDTH, EYE_LINE, PANEL, autoHang, clamp, conflicts, doorSpan, freeSpot, frameWidth, hangHeight, itemsOnWall, round, wallLength, workSize, type Doors } from "@/lib/museum/layout";
import { WALLS, dimensions, floorNames, frameColors, frameNames, imageUrl, lightingNames, limits, wallColors, wallNames, type FloorId, type FrameId, type LightingId, type Placement, type Room, type WallId, type Work } from "@/lib/museum/types";
import { EnvironmentPicker } from "./EnvironmentPicker";
import { Field } from "./forms";

type Props = { expoId: string; number: number; initial: Room; works: Work[]; doors: Doors; elsewhere: Record<string, number> };

export function RoomEditor({ expoId, number, initial, works, doors, elsewhere }: Props) {
  const [room, setRoom] = useState(initial);
  const [savedRoom, setSavedRoom] = useState(initial);
  const [past, setPast] = useState<Room[]>([]);
  const [wall, setWall] = useState<WallId>(() => WALLS.find((w) => initial.placements.some((p) => p.wall === w)) ?? "N");
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ key: string; dx: number; dy: number; before: Room; moved: boolean } | null>(null);

  const byId = useMemo(() => Object.fromEntries(works.map((w) => [w.id, w])), [works]);
  const dirty = room !== savedRoom;
  const len = wallLength(room, wall);
  const door = doorSpan(room, wall, doors);
  const bad = conflicts(room, wall, byId, doors);
  const current = room.placements.find((p) => p.workId === selected && p.wall === wall);
  const panelHere = room.panelWall === wall;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Toute modification passe par ici : elle est annulable. */
  const commit = (next: Room, from = room) => { setPast((p) => [...p.slice(-49), from]); setRoom(next); setNote(""); };
  const patch = (p: Partial<Room>) => commit({ ...room, ...p });
  const undo = () => { const prev = past.at(-1); if (prev) { setRoom(prev); setPast(past.slice(0, -1)); } };

  const moved = (r: Room, key: string, x: number, y: number): Room => {
    if (key === "panel") return { ...r, panelX: round(clamp(x, PANEL.width / 2, Math.max(PANEL.width / 2, len - PANEL.width / 2))) };
    return {
      ...r,
      placements: r.placements.map((p) => {
        if (p.workId !== key) return p;
        const { w, h } = workSize(byId[key], p.frame);
        return { ...p, x: round(clamp(x, w / 2, Math.max(w / 2, len - w / 2))), y: round(clamp(y, h / 2 + 0.05, Math.max(h / 2 + 0.05, r.height - h / 2 - 0.05))) };
      }),
    };
  };
  const setPlacement = (id: string, p: Partial<Placement>) => patch({ placements: room.placements.map((x) => (x.workId === id ? { ...x, ...p } : x)) });

  const toMeters = (e: React.PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [p.x, room.height - p.y] as const;
  };
  const down = (e: React.PointerEvent, key: string, x: number, y: number) => {
    const [mx, my] = toMeters(e);
    drag.current = { key, dx: x - mx, dy: y - my, before: room, moved: false };
    svg.current!.setPointerCapture(e.pointerId);
    setSelected(key);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const [mx, my] = toMeters(e);
    let [x, y] = [mx + d.dx, my + d.dy];
    // Aimantation : hauteur d'accrochage conseillée, puis alignement sur les œuvres voisines.
    const work = byId[d.key];
    const guides = [work ? hangHeight(work.heightCm / 100) : PANEL.y, ...itemsOnWall(room, wall, byId).filter((i) => i.key !== d.key && i.key !== "panel").map((i) => i.y)];
    y = guides.find((g) => Math.abs(g - y) < 0.05) ?? y;
    if (Math.abs(x - len / 2) < 0.06) x = len / 2;
    d.moved = true;
    setRoom((r) => moved(r, d.key, x, y));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved && d.before !== room) { setPast((p) => [...p.slice(-49), d.before]); setNote(""); }
  };
  const key = (e: React.KeyboardEvent, id: string, x: number, y: number) => {
    const s = e.shiftKey ? 0.01 : 0.05;
    const step = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (step) { e.preventDefault(); commit(moved(room, id, x + step[0], y + step[1])); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(id); }
  };
  const remove = (id: string) => { setSelected(null); if (id === "panel") patch({ panelWall: null }); else patch({ placements: room.placements.filter((p) => p.workId !== id) }); };

  const hang = (work: Work, target = wall) => {
    const frame = room.placements.at(-1)?.frame ?? "noir";
    const { w, h } = workSize(work, frame);
    const others = { ...room, placements: room.placements.filter((p) => p.workId !== work.id) };
    const x = freeSpot(others, target, byId, doors, w);
    if (x === null) return setNote(`Plus assez de place pour « ${work.title} » sur ce mur. Choisissez un autre mur ou agrandissez la salle.`);
    commit({ ...others, placements: [...others.placements, { workId: work.id, wall: target, x, y: round(Math.min(hangHeight(h), room.height - h / 2 - 0.1)), frame }] });
    setWall(target);
    setSelected(work.id);
  };
  const auto = () => {
    const hung = WALLS.flatMap((w) => room.placements.filter((p) => p.wall === w && byId[p.workId]).sort((a, b) => a.x - b.x));
    const result = autoHang(room, hung.map((p) => byId[p.workId]), doors, Object.fromEntries(hung.map((p) => [p.workId, p.frame])));
    if (result.rest.length) return setNote(`La salle est trop petite : ${result.rest.length} œuvre${result.rest.length > 1 ? "s" : ""} ne tien${result.rest.length > 1 ? "nent" : "t"} pas. Agrandissez-la ou retirez des œuvres.`);
    commit(result.room);
  };
  const save = () => start(async () => {
    const sent = room;
    try {
      const r = await saveRoom(expoId, sent);
      if (r.error) return setNote(r.error);
      setSavedRoom(sent);
      setNote("Salle enregistrée.");
    } catch {
      setNote("L'enregistrement a échoué. Vérifiez votre connexion, puis réessayez.");
    }
  });

  const needle = q.trim().toLowerCase();
  const library = works.filter((w) => !room.placements.some((p) => p.workId === w.id) && (!needle || `${w.title} ${w.artistName ?? ""} ${w.year}`.toLowerCase().includes(needle)));

  return (
    <>
      <div className="sticky top-0 z-20 -mx-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-plaster px-5 py-3 sm:-mx-8 sm:px-8">
        <h1 className="text-3xl">{number}. {room.name || "Salle"}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className="mr-2 text-sm text-mute-m">{dirty ? "Modifications non enregistrées" : ""}</p>
          <button type="button" className="m-btn-line" onClick={undo} disabled={!past.length}>Annuler</button>
          {dirty ? <button type="button" className="m-btn-line" disabled title="Enregistrez d'abord la salle">Voir en 3D</button> : <Link href={`/admin/musee/expositions/${expoId}/apercu?salle=${room.id}`} className="m-btn-line">Voir en 3D</Link>}
          <button type="button" className="m-btn" onClick={save} disabled={!dirty || pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </div>
      <p role="alert" className="min-h-6 text-sm font-semibold">{note}</p>

      <div className="mt-2 grid gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-px" role="tablist" aria-label="Murs">
            {WALLS.map((w) => {
              const n = room.placements.filter((p) => p.wall === w).length;
              const issue = conflicts(room, w, byId, doors).size > 0;
              return (
                <button key={w} type="button" role="tab" aria-selected={wall === w} onClick={() => { setWall(w); setSelected(null); }} className={`cursor-pointer px-4 py-3 text-sm font-semibold ${wall === w ? "bg-ink-m text-white" : "bg-white hover:text-signal"}`}>
                  {wallNames[w]} <span className="tabular-nums opacity-60">{n}</span>{issue && <span className="ml-1.5 text-red-500" title="Accrochage à revoir">!</span>}
                </button>
              );
            })}
          </div>
          <svg
            ref={svg} viewBox={`-0.15 -0.15 ${len + 0.3} ${room.height + 0.6}`} className="block max-h-[62vh] w-full touch-none select-none bg-[#cfd3d1]"
            onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerDown={(e) => { if (e.target === e.currentTarget || (e.target as Element).hasAttribute("data-wall")) setSelected(null); }}
          >
            <rect data-wall="" width={len} height={room.height} fill={wallTone(room)} />
            <rect y={room.height} width={len} height=".12" fill="#77706a" />
            <g className="pointer-events-none" strokeWidth=".014">
              <line x1="0" x2={len} y1={room.height - EYE_LINE} y2={room.height - EYE_LINE} stroke="#fff" opacity=".7" />
              <line x1="0" x2={len} y1={room.height - EYE_LINE} y2={room.height - EYE_LINE} stroke="#1f45d6" strokeDasharray=".08 .08" />
            </g>
            {door && <g className="pointer-events-none"><rect x={door[0]} y={room.height - DOOR_HEIGHT} width={DOOR_WIDTH} height={DOOR_HEIGHT} fill="#15181b" opacity=".75" /><text x={(door[0] + door[1]) / 2} y={room.height - 1.35} textAnchor="middle" fontSize=".22" fill="#fff">Passage</text></g>}
            {Array.from({ length: Math.floor(len) + 1 }, (_, i) => <g key={i} className="pointer-events-none"><line x1={i} x2={i} y1={room.height + 0.12} y2={room.height + 0.2} stroke="#15181b" strokeWidth=".015" /><text x={i} y={room.height + 0.38} fontSize=".15" textAnchor="middle" fill="#15181b">{i} m</text></g>)}
            {panelHere && (
              <g tabIndex={0} role="button" aria-label="Texte de salle" className="cursor-grab outline-none" onPointerDown={(e) => down(e, "panel", room.panelX, PANEL.y)} onKeyDown={(e) => key(e, "panel", room.panelX, PANEL.y)} onFocus={() => setSelected("panel")}>
                <rect x={room.panelX - PANEL.width / 2} y={room.height - PANEL.y - PANEL.height / 2} width={PANEL.width} height={PANEL.height} fill="#fff" fillOpacity=".5" stroke={bad.has("panel") ? "#c81e1e" : selected === "panel" ? "#1f45d6" : "#15181b"} strokeWidth={selected === "panel" || bad.has("panel") ? 0.035 : 0.01} />
                <text x={room.panelX} y={room.height - PANEL.y} fontSize=".17" textAnchor="middle" fill="#15181b">Texte de salle</text>
              </g>
            )}
            {room.placements.filter((p) => p.wall === wall && byId[p.workId]).map((p) => {
              const w = byId[p.workId];
              const [ww, wh] = [w.widthCm / 100, w.heightCm / 100];
              const f = frameWidth(w, p.frame);
              const [x, y] = [p.x - ww / 2, room.height - p.y - wh / 2];
              const mark = bad.has(p.workId) ? "#c81e1e" : selected === p.workId ? "#1f45d6" : null;
              return (
                <g key={p.workId} tabIndex={0} role="button" aria-label={`${w.title}, à ${p.x} m du bord gauche`} className="cursor-grab outline-none" onPointerDown={(e) => down(e, p.workId, p.x, p.y)} onKeyDown={(e) => key(e, p.workId, p.x, p.y)} onFocus={() => setSelected(p.workId)}>
                  <rect x={x - f} y={y - f} width={ww + 2 * f} height={wh + 2 * f} fill={frameColors[p.frame]} />
                  <image href={imageUrl(w.image, "small")} x={x} y={y} width={ww} height={wh} preserveAspectRatio="xMidYMid slice" />
                  {mark && <rect x={x - f - 0.03} y={y - f - 0.03} width={ww + 2 * f + 0.06} height={wh + 2 * f + 0.06} fill="none" stroke="#fff" strokeWidth=".07" />}
                  {mark && <rect x={x - f - 0.03} y={y - f - 0.03} width={ww + 2 * f + 0.06} height={wh + 2 * f + 0.06} fill="none" stroke={mark} strokeWidth=".035" />}
                </g>
              );
            })}
          </svg>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-mute-m">Glissez une œuvre pour la déplacer. Au clavier : flèches (Maj pour 1 cm), Suppr pour décrocher. Ligne bleue : hauteur du regard.</p>
            <button type="button" className="m-btn-line" onClick={auto} disabled={!room.placements.length}>Répartir toute la salle</button>
          </div>
          {bad.size > 0 && <p className="mt-2 text-sm font-semibold text-red-700">Les éléments encadrés en rouge se chevauchent, dépassent du mur ou masquent un passage.</p>}

          {current && byId[current.workId] && (
            <section className="mt-5 grid gap-5 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-end" aria-label="Œuvre sélectionnée">
              <div className="sm:col-span-2"><p className="font-semibold">{byId[current.workId].title}</p><p className="text-sm text-mute-m">{dimensions(byId[current.workId])}</p></div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Field label="Mur"><select className="m-input" value={wall} onChange={(e) => hang(byId[current.workId], e.target.value as WallId)}>{WALLS.map((w) => <option key={w} value={w}>{wallNames[w]}</option>)}</select></Field>
                <Field label="Cadre"><select className="m-input" value={current.frame} onChange={(e) => setPlacement(current.workId, { frame: e.target.value as FrameId })}>{Object.entries(frameNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Meters label="Depuis la gauche (m)" value={current.x} onChange={(x) => commit(moved(room, current.workId, x, current.y))} />
                <Meters label="Centre à (m du sol)" value={current.y} onChange={(y) => commit(moved(room, current.workId, current.x, y))} />
              </div>
              <button type="button" className="m-btn-line" onClick={() => remove(current.workId)}>Décrocher</button>
            </section>
          )}

          <section className="mt-10 border-t border-line-m pt-7">
            <h2 className="mb-1.5 text-xl">Environnement</h2>
            <p className="mb-5 text-sm text-mute-m">Il règle l&apos;architecture, les couleurs, le sol et la lumière. Vous pouvez ensuite ajuster chaque détail.</p>
            <EnvironmentPicker value={room.environment} onPick={(id) => commit(applyEnvironment(room, id))} />
          </section>

          <section className="mt-10 grid gap-x-10 gap-y-5 border-t border-line-m pt-7 lg:grid-cols-2">
            <div className="space-y-5">
              <Field label="Nom de la salle"><input className="m-input" maxLength={120} value={room.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
              <Field label="Texte mural" hint={`${room.text.length}/700 caractères`}><textarea className="m-input" rows={5} maxLength={700} value={room.text} onChange={(e) => patch({ text: e.target.value })} /></Field>
              <Field label="Emplacement du texte">
                <select className="m-input" value={room.panelWall ?? ""} onChange={(e) => {
                  const w = (e.target.value || null) as WallId | null;
                  if (!w) return patch({ panelWall: null });
                  const x = freeSpot({ ...room, panelWall: null }, w, byId, doors, PANEL.width);
                  if (x === null) return setNote("Plus assez de place pour le texte sur ce mur.");
                  commit({ ...room, panelWall: w, panelX: x });
                  setWall(w);
                  setSelected("panel");
                }}>
                  <option value="">Ne pas afficher</option>
                  {WALLS.map((w) => <option key={w} value={w}>{wallNames[w]}</option>)}
                </select>
              </Field>
            </div>
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                {([["width", "Largeur (m)"], ["depth", "Profondeur (m)"], ["height", "Hauteur (m)"]] as const).map(([k, l]) => <Meters key={k} label={l} value={room[k]} min={limits[k][0]} max={limits[k][1]} onChange={(v) => patch({ [k]: v })} />)}
              </div>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">Couleur des murs</legend>
                {environments[room.environment].tone && <p className="text-sm text-mute-m">Cet environnement garde sa matière brute : {environments[room.environment].wall === "brique" ? "la brique" : "le béton"}.</p>}
                <div hidden={Boolean(environments[room.environment].tone)} className="flex flex-wrap items-center gap-2 [&[hidden]]:hidden">
                  {wallColors.map((c) => <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={room.wallColor === c} onClick={() => patch({ wallColor: c })} className={`size-9 cursor-pointer border border-black/20 ${room.wallColor === c ? "outline-2 outline-offset-2 outline-signal" : ""}`} style={{ background: c }} />)}
                  <label className="ml-1 flex cursor-pointer items-center gap-2 text-sm">Autre<input type="color" value={room.wallColor} onChange={(e) => patch({ wallColor: e.target.value })} className="h-9 w-12 cursor-pointer border border-line-m bg-white p-1" /></label>
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Sol"><select className="m-input" value={room.floor} onChange={(e) => patch({ floor: e.target.value as FloorId })}>{Object.entries(floorNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Field label="Éclairage"><select className="m-input" value={room.lighting} onChange={(e) => patch({ lighting: e.target.value as LightingId })}>{Object.entries(lightingNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              </div>
            </div>
          </section>
        </div>

        <aside aria-label="Œuvres à accrocher">
          <h2 className="text-xl">Œuvres à accrocher</h2>
          <p className="mt-1.5 text-sm text-mute-m">Cliquez pour accrocher sur : {wallNames[wall].toLowerCase()}.</p>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une œuvre" className="m-input mt-3" />
          <ul className="mt-3 grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto p-0.5 sm:grid-cols-4 xl:grid-cols-2">
            {library.map((w) => (
              <li key={w.id}>
                <button type="button" onClick={() => hang(w)} className="group block w-full cursor-pointer bg-white text-left text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(w.image, "small")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  <span className="block px-2 pt-1.5 font-semibold leading-snug group-hover:text-signal">{w.title}</span>
                  <span className="block px-2 pb-2 text-mute-m">{elsewhere[w.id] ? `Déjà en salle ${elsewhere[w.id]}` : dimensions(w)}</span>
                </button>
              </li>
            ))}
            {library.length === 0 && <li className="col-span-full text-sm text-mute-m">{works.length ? "Aucune autre œuvre." : <Link href="/admin/musee/oeuvres" className="underline underline-offset-4">Ajoutez des œuvres au fonds</Link>}</li>}
          </ul>
        </aside>
      </div>
    </>
  );
}

/** Champ en mètres, validé en quittant le champ ou avec Entrée : on peut saisir librement, virgule comprise. */
function Meters({ label, value, min, max, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const apply = () => {
    if (text === null) return;
    const n = Number(text.replace(",", "."));
    setText(null);
    if (text.trim() && Number.isFinite(n)) { const v = round(clamp(n, min ?? 0, max ?? 30)); if (v !== value) onChange(v); }
  };
  return (
    <Field label={label} hint={min !== undefined ? `${min.toLocaleString("fr-FR")} à ${max}` : undefined}>
      <input inputMode="decimal" className="m-input tabular-nums" value={text ?? value.toLocaleString("fr-FR")} onChange={(e) => setText(e.target.value)} onBlur={apply} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} />
    </Field>
  );
}
