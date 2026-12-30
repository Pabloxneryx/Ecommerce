"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveRoom } from "@/app/admin/musee/actions";
import { applyDecor, decorOf, wallTone } from "@/lib/museum/environments";
import { DOOR_HEIGHT, DOOR_WIDTH, EYE_LINE, PANEL, autoHang, baseHeight, clamp, conflicts, doorSpan, floorConflicts, freeFloor, freeSpot, frameWidth, hangHeight, isSculpture, itemsOnWall, placeStatues, resizeRoom, round, wallLength, workSize, type Doors } from "@/lib/museum/layout";
import { WALLS, baseNames, baseTones, dimensions, imageUrl, limits, roomSizes, sizeOf, wallNames, type BaseId, type Placement, type Room, type RoomSize, type Statue, type WallId, type Work } from "@/lib/museum/types";
import { FrameShape } from "../FrameShape";
import { DecorPicker, FramePicker } from "./DecorPicker";
import { FloorPlan } from "./FloorPlan";
import { Field } from "./forms";
import { SizePicker } from "./SizePicker";

type Props = { expoId: string; number: number; initial: Room; works: Work[]; doors: Doors; elsewhere: Record<string, number> };

export function RoomEditor({ expoId, number, initial, works, doors, elsewhere }: Props) {
  const [room, setRoom] = useState(initial);
  const [savedRoom, setSavedRoom] = useState(initial);
  const [past, setPast] = useState<Room[]>([]);
  const [wall, setWall] = useState<WallId>(() => WALLS.find((w) => initial.placements.some((p) => p.wall === w)) ?? "N");
  /** Vue du dessus, pour les sculptures. */
  const [plan, setPlan] = useState(() => initial.sculptures.length > 0 && !initial.placements.length);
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
  const badFloor = floorConflicts(room, byId, doors);
  const current = plan ? undefined : room.placements.find((p) => p.workId === selected && p.wall === wall);
  const statue = plan ? room.sculptures.find((s) => s.workId === selected && byId[s.workId]) : undefined;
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
  const remove = (id: string) => { setSelected(null); if (id === "panel") patch({ panelWall: null }); else patch({ placements: room.placements.filter((p) => p.workId !== id), sculptures: room.sculptures.filter((s) => s.workId !== id) }); };
  const setStatue = (s: Statue, from = room): Room => ({ ...from, sculptures: from.sculptures.map((x) => (x.workId === s.workId ? s : x)) });
  const openWall = (w: WallId) => { setPlan(false); setWall(w); setSelected(null); };

  const stand = (work: Work) => {
    const s = freeFloor(room, work, byId, doors, 0.3);
    setPlan(true);
    if (!s) return setNote(work.heightCm / 100 + 0.2 > room.height ? `« ${work.title} » est plus haute que la salle. Augmentez la hauteur sous plafond.` : `Plus assez de place au sol pour « ${work.title} ». Agrandissez la salle ou déplacez une autre sculpture.`);
    commit({ ...room, sculptures: [...room.sculptures, s] });
    setSelected(work.id);
  };
  const hang = (work: Work, target = wall) => {
    setPlan(false);
    const frame = room.placements.find((p) => p.workId === work.id)?.frame ?? room.frame;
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
    const floor = placeStatues(result.room, room.sculptures.flatMap((s) => byId[s.workId] ?? []), doors);
    result.rest.push(...floor.rest);
    // Socles et orientations choisis à la main sont conservés.
    result.room = { ...result.room, sculptures: floor.room.sculptures.map((s) => { const old = room.sculptures.find((o) => o.workId === s.workId)!; return { ...old, x: s.x, z: s.z }; }) };
    if (result.rest.length) return setNote(`La salle est trop petite : ${result.rest.length} œuvre${result.rest.length > 1 ? "s" : ""} ne tien${result.rest.length > 1 ? "nent" : "t"} pas. Agrandissez-la ou retirez des œuvres.`);
    commit(result.room);
  };
  /** Nouvelle taille : tout suit en proportion. Si des œuvres se gênent, la salle est répartie de nouveau. */
  const resize = (size: Partial<RoomSize>) => {
    const next = resizeRoom(room, size, byId);
    const clash = (r: Room) => WALLS.some((w) => conflicts(r, w, byId, doors).size > 0) || floorConflicts(r, byId, doors).size > 0;
    if (!clash(next) || clash(room)) return commit(next);
    const hung = WALLS.flatMap((w) => next.placements.filter((p) => p.wall === w && byId[p.workId]).sort((a, b) => a.x - b.x));
    const walls = autoHang(next, hung.map((p) => byId[p.workId]), doors, Object.fromEntries(hung.map((p) => [p.workId, p.frame])));
    const floor = placeStatues(walls.room, next.sculptures.flatMap((s) => byId[s.workId] ?? []), doors);
    const rest = walls.rest.length + floor.rest.length;
    commit(rest ? next : floor.room);
    setNote(rest ? `Cette taille est trop juste pour toutes les œuvres : ${rest} ne tien${rest > 1 ? "nent" : "t"} pas. Retirez-en ou choisissez une salle plus grande.` : "Les œuvres ont été réparties de nouveau dans la salle.");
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
  const library = works.filter((w) => !room.placements.some((p) => p.workId === w.id) && !room.sculptures.some((s) => s.workId === w.id) && (!needle || `${w.title} ${w.artistName ?? ""} ${w.year}`.toLowerCase().includes(needle)));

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
          <div className="flex flex-wrap gap-px" role="tablist" aria-label="Murs et sol">
            {WALLS.map((w) => {
              const n = room.placements.filter((p) => p.wall === w).length;
              const issue = conflicts(room, w, byId, doors).size > 0;
              return (
                <button key={w} type="button" role="tab" aria-selected={!plan && wall === w} onClick={() => openWall(w)} className={`cursor-pointer px-4 py-3 text-sm font-semibold ${!plan && wall === w ? "bg-ink-m text-white" : "bg-white hover:text-signal"}`}>
                  {wallNames[w]} <span className="tabular-nums opacity-60">{n}</span>{issue && <span className="ml-1.5 text-red-500" title="Accrochage à revoir">!</span>}
                </button>
              );
            })}
            <button type="button" role="tab" aria-selected={plan} onClick={() => { setPlan(true); setSelected(null); }} className={`cursor-pointer px-4 py-3 text-sm font-semibold ${plan ? "bg-ink-m text-white" : "bg-white hover:text-signal"}`}>
              Au sol <span className="tabular-nums opacity-60">{room.sculptures.length}</span>{badFloor.size > 0 && <span className="ml-1.5 text-red-500" title="Emplacement à revoir">!</span>}
            </button>
          </div>
          {plan && (
            <FloorPlan
              room={room} works={byId} doors={doors} selected={selected} onSelect={setSelected} onRemove={remove} onWall={openWall}
              onDrag={(s) => setRoom((r) => setStatue(s, r))} onDrop={(before) => { setPast((p) => [...p.slice(-49), before]); setNote(""); }} onNudge={(s) => commit(setStatue(s))}
            />
          )}
          {!plan && <svg
            ref={svg} viewBox={`-0.15 -0.15 ${len + 0.3} ${room.height + 0.6}`} className="block max-h-[62vh] w-full touch-none select-none bg-[#cfd3d1]"
            onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerDown={(e) => { if (e.target === e.currentTarget || (e.target as Element).hasAttribute("data-wall")) setSelected(null); }}
          >
            <rect data-wall="" width={len} height={room.height} fill={wallTone(room, wall)} />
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
                  <FrameShape x={x} y={y} w={ww} h={wh} f={f} frame={p.frame} />
                  <image href={imageUrl(w.image, "small")} x={x} y={y} width={ww} height={wh} preserveAspectRatio="xMidYMid slice" />
                  {mark && <rect x={x - f - 0.03} y={y - f - 0.03} width={ww + 2 * f + 0.06} height={wh + 2 * f + 0.06} fill="none" stroke="#fff" strokeWidth=".07" />}
                  {mark && <rect x={x - f - 0.03} y={y - f - 0.03} width={ww + 2 * f + 0.06} height={wh + 2 * f + 0.06} fill="none" stroke={mark} strokeWidth=".035" />}
                </g>
              );
            })}
          </svg>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-xs leading-relaxed text-mute-m">{plan ? "Salle vue de dessus. Glissez une sculpture pour la déplacer ; sa pointe indique la face avant. Au clavier : flèches (Maj pour 5 cm), Suppr pour retirer. Cliquez sur un mur pour l'ouvrir." : "Glissez une œuvre pour la déplacer. Au clavier : flèches (Maj pour 1 cm), Suppr pour décrocher. Ligne bleue : hauteur du regard."}</p>
            <button type="button" className="m-btn-line" onClick={auto} disabled={!room.placements.length && !room.sculptures.length}>Répartir toute la salle</button>
          </div>
          {plan && badFloor.size > 0 && <p className="mt-2 text-sm font-semibold text-red-700">Les sculptures en rouge se touchent, dépassent de la salle ou bloquent un passage.</p>}
          {!plan && bad.size > 0 && <p className="mt-2 text-sm font-semibold text-red-700">Les éléments encadrés en rouge se chevauchent, dépassent du mur ou masquent un passage.</p>}

          {current && byId[current.workId] && (
            <section className="mt-5 grid gap-5 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-end" aria-label="Œuvre sélectionnée">
              <div className="sm:col-span-2"><p className="font-semibold">{byId[current.workId].title}</p><p className="text-sm text-mute-m">{dimensions(byId[current.workId])}</p></div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <Field label="Mur"><select className="m-input" value={wall} onChange={(e) => hang(byId[current.workId], e.target.value as WallId)}>{WALLS.map((w) => <option key={w} value={w}>{wallNames[w]}</option>)}</select></Field>
                <Meters label="Depuis la gauche (m)" value={current.x} onChange={(x) => commit(moved(room, current.workId, x, current.y))} />
                <Meters label="Centre à (m du sol)" value={current.y} onChange={(y) => commit(moved(room, current.workId, current.x, y))} />
              </div>
              <button type="button" className="m-btn-line" onClick={() => remove(current.workId)}>Décrocher</button>
              <div className="sm:col-span-2"><FramePicker legend="Cadre de cette œuvre" value={current.frame} onPick={(frame) => setPlacement(current.workId, { frame })} /></div>
            </section>
          )}

          {statue && <StatueCard key={statue.workId} work={byId[statue.workId]} statue={statue} room={room} onChange={(s) => commit(setStatue(s))} onRemove={() => remove(statue.workId)} />}

          <section className="mt-10 border-t border-line-m pt-7">
            <h2 className="mb-1.5 text-xl">Taille de la salle</h2>
            <p className="mb-5 text-sm text-mute-m">Choisissez un format ou saisissez vos dimensions. Les œuvres suivent.</p>
            <SizePicker value={sizeOf(room)} onPick={(id) => { if (id) { const { width, depth, height } = roomSizes[id]; resize({ width, depth, height }); } }} />
            <div className="mt-5 grid max-w-xl grid-cols-3 gap-4">
              {([["width", "Largeur (m)"], ["depth", "Profondeur (m)"], ["height", "Hauteur (m)"]] as const).map(([k, l]) => <Meters key={k} label={l} value={room[k]} min={limits[k][0]} max={limits[k][1]} onChange={(v) => resize({ [k]: v })} />)}
            </div>
          </section>

          <section className="mt-10 border-t border-line-m pt-7">
            <h2 className="mb-1.5 text-xl">Décor</h2>
            <p className="mb-6 text-sm text-mute-m">L&apos;aperçu montre vos réglages avant l&apos;enregistrement, sans les passages vers les autres salles. Cliquez sur une œuvre pour la sélectionner.</p>
            <DecorPicker
              decor={decorOf(room)} room={room} works={byId} wall={wall} onWall={openWall}
              onChange={(p) => commit(applyDecor(room, p))}
              onPick={(id) => { const p = room.placements.find((x) => x.workId === id); if (p) { openWall(p.wall); setSelected(id); } else if (room.sculptures.some((s) => s.workId === id)) { setPlan(true); setSelected(id); } }}
            />
          </section>

          <section className="mt-10 grid gap-x-10 gap-y-5 border-t border-line-m pt-7">
            <div className="max-w-xl space-y-5">
              <Field label="Nom de la salle"><input className="m-input" maxLength={120} value={room.name} onChange={(e) => patch({ name: e.target.value })} /></Field>
              <Field label="Texte mural" hint={`${room.text.length}/700 caractères`}><textarea className="m-input" rows={5} maxLength={700} value={room.text} onChange={(e) => patch({ text: e.target.value })} /></Field>
              <Field label="Emplacement du texte">
                <select className="m-input" value={room.panelWall ?? ""} onChange={(e) => {
                  const w = (e.target.value || null) as WallId | null;
                  if (!w) return patch({ panelWall: null });
                  const x = freeSpot({ ...room, panelWall: null }, w, byId, doors, PANEL.width);
                  if (x === null) return setNote("Plus assez de place pour le texte sur ce mur.");
                  commit({ ...room, panelWall: w, panelX: x });
                  openWall(w);
                  setSelected("panel");
                }}>
                  <option value="">Ne pas afficher</option>
                  {WALLS.map((w) => <option key={w} value={w}>{wallNames[w]}</option>)}
                </select>
              </Field>
            </div>
          </section>
        </div>

        <aside aria-label="Œuvres à placer">
          <h2 className="text-xl">Œuvres à placer</h2>
          <p className="mt-1.5 text-sm text-mute-m">Cliquez : un tableau s&apos;accroche sur le {wallNames[wall].toLowerCase()}, une sculpture se pose au sol.</p>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une œuvre" className="m-input mt-3" />
          <ul className="mt-3 grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto p-0.5 sm:grid-cols-4 xl:grid-cols-2">
            {library.map((w) => (
              <li key={w.id}>
                <button type="button" onClick={() => (isSculpture(w) ? stand(w) : hang(w))} className="group block w-full cursor-pointer bg-white text-left text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(w.image, "small")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  <span className="block px-2 pt-1.5 font-semibold leading-snug group-hover:text-signal">{w.title}</span>
                  <span className="block px-2 pb-2 text-mute-m">{elsewhere[w.id] ? `Déjà en salle ${elsewhere[w.id]}` : isSculpture(w) ? `Sculpture, ${dimensions(w)}` : dimensions(w)}</span>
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

/** Réglages d'une sculpture : socle, orientation et position. */
function StatueCard({ work, statue: s, room, onChange, onRemove }: { work: Work; statue: Statue; room: Room; onChange: (s: Statue) => void; onRemove: () => void }) {
  const turn = (t: number) => onChange({ ...s, turn: ((Math.round(t) % 360) + 360) % 360 });
  const pickBase = (base: BaseId) => onChange({ ...s, base, baseHeight: base === "estrade" ? 0.12 : s.base === "estrade" || s.baseHeight < 0.2 ? round(clamp(1.5 - work.heightCm / 200, 0.3, 1.1)) : s.baseHeight });
  const free = room.height - baseHeight(s) - work.heightCm / 100;
  return (
    <section className="mt-5 grid gap-6 bg-white p-5" aria-label="Sculpture sélectionnée">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="font-semibold">{work.title}</p><p className="text-sm text-mute-m">{dimensions(work)}</p>{free < 0 && <p className="mt-1 text-sm font-semibold text-red-700">Elle dépasse le plafond : baissez le socle ou rehaussez la salle.</p>}</div>
        <button type="button" className="m-btn-line" onClick={onRemove}>Retirer de la salle</button>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold">Présentation</legend>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-3">
          {(Object.keys(baseNames) as BaseId[]).map((b) => (
            <button key={b} type="button" aria-pressed={s.base === b} onClick={() => pickBase(b)} className="group flex cursor-pointer flex-col text-left">
              <svg viewBox="0 0 60 48" className={`block w-full bg-[#cdd1ce] ${s.base === b ? "outline-2 outline-offset-2 outline-signal" : ""}`} aria-hidden="true">
                <rect y="42" width="60" height="6" fill="#a5a9a4" />
                {b === "colonne" ? <path d="M21 42v-2.5h2.5V24H21v-2.5h18V24h-2.5v15.5H39V42z" fill={baseTones[b]} /> : b !== "aucun" && <rect x={b === "estrade" ? 12 : 21} y={b === "estrade" ? 38 : 22} width={b === "estrade" ? 36 : 18} height={b === "estrade" ? 4 : 20} fill={baseTones[b]} />}
                <path transform={`translate(30 ${b === "aucun" ? 42 : b === "estrade" ? 38 : 22})`} d="M-6 0c0-5 3-6 3.5-8.5-1.7-1-2.500-3-2-5.5.5-2.5 2.5-4 4.5-4s4 1.5 4.5 4c.5 2.5-.3 4.5-2 5.5C3-6 6-5 6 0z" fill="#5c6065" />
              </svg>
              <span className="mt-1.5 block text-xs leading-snug group-hover:text-signal">{baseNames[b]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
        {s.base !== "aucun" && <Meters label="Hauteur du socle (m)" value={s.baseHeight} min={limits.base[0]} max={limits.base[1]} onChange={(v) => onChange({ ...s, baseHeight: v })} />}
        <Meters label="Depuis le mur de gauche (m)" value={round(s.x + room.width / 2)} max={room.width} onChange={(v) => onChange({ ...s, x: round(v - room.width / 2) })} />
        <Meters label="Depuis le mur du fond (m)" value={round(s.z + room.depth / 2)} max={room.depth} onChange={(v) => onChange({ ...s, z: round(v - room.depth / 2) })} />
      </div>
      <div>
        <p className="text-sm font-semibold" id="orientation">Orientation</p>
        <div className="mt-2 flex flex-wrap items-center gap-px">
          <button type="button" className="m-chip" onClick={() => turn(s.turn - 15)} aria-label="Tourner de 15 degrés vers la gauche">↺ 15°</button>
          <button type="button" className="m-chip" onClick={() => turn(s.turn + 15)} aria-label="Tourner de 15 degrés vers la droite">↻ 15°</button>
          {([["Face à l'entrée", 0], ["Face au mur de droite", 90], ["Face au fond", 180], ["Face au mur de gauche", 270]] as const).map(([l, a]) => <button key={a} type="button" aria-pressed={s.turn === a} className={`m-chip ${s.turn === a ? "text-signal" : ""}`} onClick={() => turn(a)}>{l}</button>)}
        </div>
      </div>
    </section>
  );
}

/** Champ en mètres, validé en quittant le champ ou avec Entrée : on peut saisir librement, virgule comprise. */
function Meters({ label, value, min, max, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const apply = () => {
    if (text === null) return;
    const n = Number(text.replace(",", "."));
    setText(null);
    if (text.trim() && Number.isFinite(n)) { const v = round(clamp(n, min ?? 0, max ?? limits.depth[1])); if (v !== value) onChange(v); }
  };
  return (
    <Field label={label} hint={min !== undefined ? `${min.toLocaleString("fr-FR")} à ${max}` : undefined}>
      <input inputMode="decimal" className="m-input tabular-nums" value={text ?? value.toLocaleString("fr-FR")} onChange={(e) => setText(e.target.value)} onBlur={apply} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} />
    </Field>
  );
}
