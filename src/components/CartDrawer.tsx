"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "./cart";
import { getProduct, getProducts } from "@/lib/products";
import { price } from "@/lib/format";
import { ProductArt } from "./ProductArt";
import { FreeShippingBar } from "./FreeShippingBar";
import { QtyPicker } from "./QtyPicker";

export function CartDrawer() {
  const { open, setOpen, q, setQty, remove, add, lines } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  if (!open) return null;

  // Cross-sell : produits associés aux articles du panier, pas encore dans le panier
  const inCart = new Set(lines.map((l) => l.slug));
  const suggestions = getProducts(
    Array.from(new Set(lines.flatMap((l) => getProduct(l.slug)?.pairsWith ?? []))).filter((s) => !inCart.has(s)),
  ).slice(0, 2);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Panier">
      <button className="animate-fade-in absolute inset-0 bg-night/40 backdrop-blur-[2px]" aria-label="Fermer le panier" onClick={() => setOpen(false)} />
      <aside className="animate-slide-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-sand shadow-2xl">
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="text-xl text-night">Votre panier</h2>
          <button onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-sand-2" aria-label="Fermer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        {q.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="font-display text-2xl text-night">Votre panier est vide</p>
            <p className="text-sm text-muted">Commencez par notre best-seller, le masque en soie.</p>
            <Link href="/boutique" onClick={() => setOpen(false)} className="btn-primary">Découvrir la boutique</Link>
          </div>
        ) : (
          <>
            <div className="px-6 pt-4"><FreeShippingBar amount={q.subtotal - q.discount} /></div>
            <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              {q.lines.map((l) => {
                const p = getProduct(l.slug)!;
                return (
                  <li key={l.slug} className="flex gap-4">
                    <Link href={`/produits/${p.slug}`} onClick={() => setOpen(false)} className="w-20 shrink-0 overflow-hidden rounded-xl">
                      <ProductArt product={p} className="aspect-square w-full" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between gap-2">
                        <Link href={`/produits/${p.slug}`} onClick={() => setOpen(false)} className="text-sm font-medium leading-snug hover:underline">{p.name}</Link>
                        <span className="text-sm font-semibold">{price(l.total)}</span>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <QtyPicker value={l.qty} onChange={(n) => setQty(l.slug, n)} small />
                        <button onClick={() => remove(l.slug)} className="text-xs text-muted underline hover:text-ink">Retirer</button>
                      </div>
                    </div>
                  </li>
                );
              })}
              {suggestions.length > 0 && (
                <li className="pt-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Complétez votre rituel</p>
                  <div className="space-y-3">
                    {suggestions.map((p) => (
                      <div key={p.slug} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                        <ProductArt product={p} className="aspect-square w-14 shrink-0 rounded-lg" />
                        <div className="flex-1 text-sm">
                          <p className="font-medium leading-snug">{p.name}</p>
                          <p className="text-muted">{price(p.price)}</p>
                        </div>
                        <button onClick={() => add(p.slug)} className="rounded-full border border-night/20 px-3 py-1.5 text-xs font-semibold hover:border-night">+ Ajouter</button>
                      </div>
                    ))}
                  </div>
                </li>
              )}
            </ul>
            <footer className="space-y-3 border-t border-line bg-white px-6 py-5">
              <div className="flex justify-between text-sm"><span>Sous-total</span><span>{price(q.subtotal)}</span></div>
              {q.discount > 0 && <div className="flex justify-between text-sm text-emerald-700"><span>Réduction {q.discountCode}</span><span>−{price(q.discount)}</span></div>}
              <div className="flex justify-between text-sm"><span>Livraison</span><span>{q.shipping === 0 ? "Offerte" : price(q.shipping)}</span></div>
              <div className="flex justify-between border-t border-line pt-3 font-semibold"><span>Total TTC</span><span>{price(q.total)}</span></div>
              <Link href="/commande" onClick={() => setOpen(false)} className="btn-primary w-full">Commander en toute sécurité</Link>
              <p className="text-center text-xs text-muted">Paiement sécurisé · 30 nuits pour essayer · Retours gratuits</p>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
