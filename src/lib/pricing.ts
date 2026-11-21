import { getProduct } from "./products";
import { site } from "./site";

export type CartLine = { slug: string; qty: number };

export type PricedLine = { slug: string; name: string; qty: number; unit: number; total: number };

export type Quote = {
  lines: PricedLine[];
  subtotal: number;
  discount: number;
  discountCode: string | null;
  shipping: number;
  total: number;
};

const codes: Record<string, number> = {
  [site.welcomeCode]: site.welcomePercent,
};

export function normalizeCode(code?: string | null) {
  const c = (code ?? "").trim().toUpperCase();
  return c && codes[c] ? c : null;
}

/** Calcul de prix unique, utilisé côté client pour l'affichage et côté serveur pour encaisser. */
export function quote(lines: CartLine[], code?: string | null): Quote {
  const priced: PricedLine[] = [];
  for (const l of lines) {
    const p = getProduct(l.slug);
    const qty = Math.max(0, Math.min(20, Math.floor(l.qty)));
    if (!p || qty === 0) continue;
    priced.push({ slug: p.slug, name: p.name, qty, unit: p.price, total: p.price * qty });
  }
  const subtotal = priced.reduce((s, l) => s + l.total, 0);
  const discountCode = normalizeCode(code);
  const discount = discountCode ? Math.round((subtotal * codes[discountCode]) / 100) : 0;
  const afterDiscount = subtotal - discount;
  const shipping = subtotal === 0 || afterDiscount >= site.freeShippingThreshold ? 0 : site.shippingCost;
  return { lines: priced, subtotal, discount, discountCode, shipping, total: afterDiscount + shipping };
}
