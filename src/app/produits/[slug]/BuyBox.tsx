"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart";
import { QtyPicker } from "@/components/QtyPicker";
import { price, deliveryWindow } from "@/lib/format";
import { site } from "@/lib/site";

export function BuyBox({ slug, name, priceCents }: { slug: string; name: string; priceCents: number }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [sticky, setSticky] = useState(false);
  const [eta, setEta] = useState<{ min: string; max: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- date calculée côté client (page statique)
    setEta(deliveryWindow());
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={ref} className="mt-8 space-y-4">
        <div className="flex gap-3">
          <QtyPicker value={qty} onChange={(n) => setQty(Math.max(1, n))} />
          <button onClick={() => add(slug, qty)} className="btn-primary flex-1 py-4 text-base">
            Ajouter au panier · {price(priceCents * qty)}
          </button>
        </div>
        <div className="grid gap-2 rounded-2xl bg-white p-4 text-sm">
          <p className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden /> En stock, expédié sous 24 h ouvrées
          </p>
          <p className="text-muted">
            {eta ? <>Livraison estimée entre le <strong className="text-ink">{eta.min}</strong> et le <strong className="text-ink">{eta.max}</strong></> : "Livraison en 2 à 3 jours ouvrés"}
            {priceCents * qty >= site.freeShippingThreshold ? " · offerte" : ` · offerte dès ${price(site.freeShippingThreshold)}`}
          </p>
          <p className="text-muted">↩︎ {site.trialNights} nuits pour essayer, retour gratuit</p>
        </div>
      </div>

      {/* Barre d'achat collante sur mobile */}
      <div className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-sand/95 p-3 backdrop-blur transition md:hidden ${sticky ? "translate-y-0" : "translate-y-full"}`} aria-hidden={!sticky}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="text-sm text-muted">{price(priceCents)}</p>
          </div>
          <button onClick={() => add(slug, 1)} className="btn-primary" tabIndex={sticky ? 0 : -1}>Ajouter</button>
        </div>
      </div>
    </>
  );
}
