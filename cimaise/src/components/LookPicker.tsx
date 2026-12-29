import type { Work } from "@/lib/options";
import { CADRES, ENTETES, FONTS, LAYOUTS, PALETTES, sameLook, THEMES, type Look } from "@/lib/themes";

function Choices<K extends "layout" | "font" | "cadre" | "entete">({ legend, k, options, look, onChange, prefix }: { legend: string; k: K; options: Record<string, { label: string; hint?: string }>; look: Look; onChange: (l: Look) => void; prefix: string }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {Object.entries(options).map(([v, o]) => (
        <label key={v} className={`opt ${k === "font" ? `face-${v}` : ""}`}>
          <input type="radio" name={prefix + k} value={v} checked={look[k] === v} onChange={() => onChange({ ...look, [k]: v })} />
          <span><strong>{o.label}</strong>{o.hint && <small>{o.hint}</small>}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Choix d'un thème complet, puis réglages un par un. Les vignettes montrent les œuvres de l'artiste. */
export function LookPicker({ look, onChange, works, prefix = "" }: { look: Look; onChange: (l: Look) => void; works: Work[]; prefix?: string }) {
  const pics = works.flatMap((w) => w.images[0]?.src ?? []);
  const current = { layout: look.layout, palette: look.palette, font: look.font, cadre: look.cadre, entete: look.entete };
  const pick = { look: current, onChange, prefix };
  return (
    <>
      <div role="group" aria-label="Thèmes" className="themes">
        {THEMES.map(({ label, look: l }) => {
          const p = PALETTES[l.palette];
          return (
            <button key={label} type="button" className="theme" aria-pressed={sameLook(l, current)} onClick={() => onChange(l)}>
              <span className={`mini mini-${l.cadre} mini-${l.entete}`} style={{ background: p.bg, color: p.ink }} aria-hidden="true">
                <b style={{ fontFamily: `var(--${l.font === "grotesque" ? "hanken" : l.font})` }}>{label.split(/[ -]/)[0]}</b>
                <span className={`mini-${l.layout}`}>
                  {Array.from({ length: l.layout === "planche" ? 12 : 3 }, (_, i) => <i key={i} style={pics.length ? { backgroundImage: `url("${pics[i % pics.length]}")` } : { opacity: 0.35 }} />)}
                </span>
              </span>
              {label}
            </button>
          );
        })}
      </div>
      <details className="tune">
        <summary>Ajuster le thème</summary>
        <div className="looks">
          <Choices legend="Accrochage" k="layout" options={LAYOUTS} {...pick} />
          <fieldset className="swatches">
            <legend>Mur : {PALETTES[look.palette].label.toLowerCase()}</legend>
            {Object.entries(PALETTES).map(([k, v]) => (
              <label key={k} title={v.label}><input type="radio" name={`${prefix}palette`} value={k} checked={look.palette === k} onChange={() => onChange({ ...current, palette: k as Look["palette"] })} /><span style={{ background: v.bg, color: v.ink }}>Aa</span><span className="sr-only">{v.label}</span></label>
            ))}
          </fieldset>
          <Choices legend="Caractères" k="font" options={FONTS} {...pick} />
          <Choices legend="Cadre" k="cadre" options={CADRES} {...pick} />
          <Choices legend="En-tête" k="entete" options={ENTETES} {...pick} />
        </div>
      </details>
    </>
  );
}
