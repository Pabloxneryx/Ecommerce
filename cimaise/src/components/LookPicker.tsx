import { FONTS, LAYOUTS, PALETTES, type Font, type Layout, type Look, type Palette } from "@/lib/options";

/** Réglages d'apparence : accrochage, mur, caractères. */
export function LookPicker({ look, onChange, prefix = "" }: { look: Look; onChange: (l: Look) => void; prefix?: string }) {
  return (
    <div className="looks">
      <fieldset>
        <legend>Accrochage</legend>
        {Object.entries(LAYOUTS).map(([k, v]) => (
          <label key={k} className="opt"><input type="radio" name={`${prefix}layout`} value={k} checked={look.layout === k} onChange={() => onChange({ ...look, layout: k as Layout })} /><span><strong>{v.label}</strong><small>{v.hint}</small></span></label>
        ))}
      </fieldset>
      <fieldset className="swatches">
        <legend>Couleur du mur : {PALETTES[look.palette].label.toLowerCase()}</legend>
        {Object.entries(PALETTES).map(([k, v]) => (
          <label key={k} title={v.label}><input type="radio" name={`${prefix}palette`} value={k} checked={look.palette === k} onChange={() => onChange({ ...look, palette: k as Palette })} /><span style={{ background: v.bg, color: v.ink }}>Aa</span><span className="sr-only">{v.label}</span></label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Caractères</legend>
        {Object.entries(FONTS).map(([k, v]) => (
          <label key={k} className={`opt face-${k}`}><input type="radio" name={`${prefix}font`} value={k} checked={look.font === k} onChange={() => onChange({ ...look, font: k as Font })} /><span><strong>{v.label}</strong></span></label>
        ))}
      </fieldset>
    </div>
  );
}
