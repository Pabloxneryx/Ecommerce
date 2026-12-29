"use client";

import { useState } from "react";

type Label = { id: number; title: string; meta: string; deal: string; qr: string };

// Les QR codes sont des SVG produits par notre serveur à partir d'une adresse : aucun texte de l'artiste n'y entre.
// Une vraie image : les navigateurs n'impriment pas toujours les fonds et les masques.
const Mark = () => <img className="mark" src="/logo.png" alt="Atelier des Beaux-Arts" />;
const Qr = ({ svg }: { svg: string }) => <span className="qr" dangerouslySetInnerHTML={{ __html: svg }} />;

export function Labels({ labels, artist, site }: { labels: Label[]; artist: string; site: { url: string; qr: string } }) {
  const [off, setOff] = useState<number[]>([]);
  const [price, setPrice] = useState(true);
  const [card, setCard] = useState(true);
  return (
    <>
      <div className="no-print label-tools">
        <label className="check"><input type="checkbox" checked={price} onChange={(e) => setPrice(e.target.checked)} /> Prix ou état</label>
        <label className="check"><input type="checkbox" checked={card} onChange={(e) => setCard(e.target.checked)} /> Étiquette de mon site</label>
        <button type="button" className="btn" onClick={() => print()} disabled={off.length === labels.length && !card}>Imprimer</button>
      </div>
      <div className="labels">
        {card && <div className="cartel"><div><strong>{artist}</strong><span>{site.url}</span></div><Qr svg={site.qr} /><Mark /></div>}
        {labels.map((l) => (
          <div key={l.id} className={`cartel ${off.includes(l.id) ? "off" : ""}`}>
            <div><span>{artist}</span><strong>{l.title}</strong><span>{l.meta}</span>{price && l.deal && <span>{l.deal}</span>}</div>
            <Qr svg={l.qr} />
            <Mark />
            <label className="check no-print"><input type="checkbox" checked={!off.includes(l.id)} onChange={() => setOff(off.includes(l.id) ? off.filter((x) => x !== l.id) : [...off, l.id])} /> <span>Imprimer<span className="sr-only"> {l.title}</span></span></label>
          </div>
        ))}
      </div>
    </>
  );
}
