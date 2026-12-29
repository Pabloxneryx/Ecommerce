"use client";

import { useState } from "react";
import { FieldError } from "./Form";

type Item = { id: number; title: string; artist: string; src: string };

export function WorkChooser({ all, initial }: { all: Item[]; initial: number[] }) {
  const [ids, setIds] = useState(initial);
  const [find, setFind] = useState("");
  const byId = new Map(all.map((w) => [w.id, w]));
  const chosen = ids.flatMap((id) => byId.get(id) ?? []);
  const shown = all.filter((w) => !ids.includes(w.id) && `${w.title} ${w.artist}`.toLowerCase().includes(find.trim().toLowerCase()));
  const move = (i: number, d: number) => { const n = chosen.map((w) => w.id); [n[i], n[i + d]] = [n[i + d], n[i]]; setIds(n); };
  return (
    <div className="chooser">
      <input type="hidden" name="works" value={chosen.map((w) => w.id).join(",")} />
      <div>
        <p className="label">Dans l&apos;exposition ({chosen.length})</p>
        {!chosen.length && <p className="empty">Choisissez des œuvres dans la liste.</p>}
        <ol className="rows">
          {chosen.map((w, i) => (
            <li key={w.id}><span className="row-pic small">{w.src && <img src={w.src} alt="" loading="lazy" />}</span><div className="grow"><strong>{w.title}</strong><p>{w.artist}</p></div>
              <div className="move"><button type="button" disabled={!i} onClick={() => move(i, -1)} aria-label={`Monter ${w.title}`}>↑</button><button type="button" disabled={i === chosen.length - 1} onClick={() => move(i, 1)} aria-label={`Descendre ${w.title}`}>↓</button></div>
              <button type="button" className="link danger" onClick={() => setIds(ids.filter((x) => x !== w.id))}>Retirer</button></li>
          ))}
        </ol>
        <FieldError name="works" />
      </div>
      <div>
        <div className="field"><label htmlFor="find">Œuvres des adhérents</label><input id="find" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Titre ou artiste" onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /></div>
        <ul className="pickable">
          {shown.slice(0, 120).map((w) => <li key={w.id}><button type="button" onClick={() => setIds([...ids, w.id])} aria-label={`Ajouter ${w.title}, ${w.artist}`}>{w.src && <img src={w.src} alt="" loading="lazy" />}<strong>{w.title}</strong><span>{w.artist}</span></button></li>)}
        </ul>
        {shown.length > 120 && <p>{shown.length - 120} autres œuvres : précisez la recherche.</p>}
        {!shown.length && <p>Aucune œuvre à ajouter.</p>}
      </div>
    </div>
  );
}
