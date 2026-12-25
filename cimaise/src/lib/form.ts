export type FormState = { ok?: string; error?: string; fields?: Record<string, string> };

export function reader(f: FormData) {
  const errors: Record<string, string> = {};
  const raw = (k: string) => { const v = f.get(k); return typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : ""; };
  return {
    errors,
    raw,
    text(k: string, max: number, required?: string) {
      const v = raw(k);
      if (required && !v) errors[k] = required;
      else if (v.length > max) errors[k] = `${max} caractères au maximum.`;
      return v;
    },
    email(k = "email") {
      const v = raw(k).toLowerCase();
      if (v.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[k] = "Indiquez une adresse e-mail valide.";
      return v;
    },
    /** Nombre à la française : « 1 200,50 ». */
    number(k: string, max: number) {
      const v = raw(k).replace(/[\s€]/g, "").replace(",", ".");
      if (!v) return null;
      const n = Number(v);
      if (!/^\d+(\.\d+)?$/.test(v) || n > max) { errors[k] = "Nombre invalide."; return null; }
      return n;
    },
    fail(): FormState | null {
      return Object.keys(errors).length ? { error: "Vérifiez les champs signalés.", fields: errors } : null;
    },
  };
}
