"use client";

import { useState } from "react";

const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

export function VisitChart({ days }: { days: { day: string; count: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.count));
  // Repère rond le plus proche au-dessus du maximum.
  const step = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 4, 5, 10].map((k) => k * step).find((n) => n >= max && (n % 2 === 0 || n === 1)) ?? max;
  const hit = at == null ? null : days[at];
  return (
    <figure className="chart">
      <figcaption>Pages vues par jour</figcaption>
      <div className="plot" onPointerLeave={() => setAt(null)}>
        {(top === 1 ? [1] : [1, 0.5]).map((k) => <span key={k} className="grid" style={{ bottom: `${k * 100}%` }}><i>{(top * k).toLocaleString("fr-FR")}</i></span>)}
        {days.map((d, i) => (
          <button key={d.day} type="button" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} aria-label={`${long.format(new Date(d.day))} : ${d.count}`}>
            <span style={{ height: `${(d.count / top) * 100}%` }} className={at === i ? "on" : ""} />
          </button>
        ))}
        {hit && <div className="tip" style={{ left: `${Math.min(86, Math.max(14, ((at! + 0.5) / days.length) * 100))}%` }}><strong>{hit.count.toLocaleString("fr-FR")}</strong> {long.format(new Date(hit.day))}</div>}
      </div>
      <div className="axis"><span>{short.format(new Date(days[0].day))}</span><span>{short.format(new Date(days[14].day))}</span><span>Aujourd&apos;hui</span></div>
      <details><summary>Voir les chiffres</summary><table><thead><tr><th>Jour</th><th>Pages vues</th></tr></thead><tbody>{[...days].reverse().map((d) => <tr key={d.day}><td>{long.format(new Date(d.day))}</td><td>{d.count.toLocaleString("fr-FR")}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
