import Link from "next/link";
import { DISCIPLINES } from "@/lib/options";

type Params = Record<string, string | string[] | undefined>;
export function readFilters(p: Params) {
  const s = (k: string) => (typeof p[k] === "string" ? p[k] : "");
  return { q: s("q").trim().slice(0, 80), discipline: DISCIPLINES.includes(s("discipline")) ? s("discipline") : "", dispo: s("dispo") === "1", page: Math.min(1000, Math.max(1, Math.floor(Number(s("page"))) || 1)) };
}
type F = ReturnType<typeof readFilters>;

export function Filters({ f, path, dispo }: { f: F; path: string; dispo?: boolean }) {
  return (
    <form action={path} className="filters" role="search">
      <div className="field"><label htmlFor="q">Rechercher</label><input id="q" name="q" type="search" defaultValue={f.q} placeholder={dispo ? "Titre, technique, artiste" : "Nom, ville"} /></div>
      <div className="field"><label htmlFor="discipline">Discipline</label>
        <select id="discipline" name="discipline" defaultValue={f.discipline}><option value="">Toutes</option>{DISCIPLINES.map((d) => <option key={d}>{d}</option>)}</select></div>
      {dispo && <label className="check"><input type="checkbox" name="dispo" value="1" defaultChecked={f.dispo} /> Disponibles seulement</label>}
      <button className="btn small">Filtrer</button>
      {(f.q || f.discipline || f.dispo) && <Link href={path}>Tout afficher</Link>}
    </form>
  );
}

export function Pager({ f, path, more }: { f: F; path: string; more: boolean }) {
  const href = (page: number) => `${path}?${new URLSearchParams({ ...(f.q && { q: f.q }), ...(f.discipline && { discipline: f.discipline }), ...(f.dispo && { dispo: "1" }), page: String(page) })}`;
  if (f.page === 1 && !more) return null;
  return <nav className="pager" aria-label="Pages">{f.page > 1 && <Link href={href(f.page - 1)}>← Page précédente</Link>}{more && <Link href={href(f.page + 1)}>Page suivante →</Link>}</nav>;
}
