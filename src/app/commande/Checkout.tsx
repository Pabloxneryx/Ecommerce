"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/cart";
import { getProduct } from "@/lib/products";
import { price } from "@/lib/format";
import { site } from "@/lib/site";
import { ProductArt } from "@/components/ProductArt";
import { FreeShippingBar } from "@/components/FreeShippingBar";

export function Checkout() {
  const { q, lines, code, applyCode, ready, clear } = useCart();
  const router = useRouter();
  const cancelled = useSearchParams().get("annule");
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState("");
  const [gift, setGift] = useState(false);
  const [state, setState] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState("");

  if (!ready) return <div className="min-h-[60vh]" />;

  if (q.lines.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-4xl text-night">Votre panier est vide</h1>
        <Link href="/boutique" className="btn-primary mt-8">Retour à la boutique</Link>
      </div>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setState("loading");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, newsletter: f.newsletter === "on", lines, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      if (data.url) {
        window.location.href = data.url; // Stripe Checkout
      } else {
        clear();
        router.push(`/commande/merci?id=${data.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      setState("idle");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl text-night">Finaliser ma commande</h1>
      {cancelled && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Le paiement a été annulé. Votre panier est toujours là.</p>}
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <form onSubmit={submit} className="space-y-8">
          <fieldset className="space-y-3">
            <legend className="mb-3 text-lg font-semibold">1. Contact</legend>
            <input name="email" type="email" required autoComplete="email" placeholder="Adresse e-mail" className="input" />
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" name="newsletter" className="accent-night" /> Recevoir nos conseils sommeil et offres (désinscription en un clic)
            </label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-lg font-semibold">2. Livraison</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="firstName" required autoComplete="given-name" placeholder="Prénom" className="input" />
              <input name="lastName" required autoComplete="family-name" placeholder="Nom" className="input" />
            </div>
            <input name="address" required autoComplete="street-address" placeholder="Adresse" className="input" />
            <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <input name="postalCode" required autoComplete="postal-code" placeholder="Code postal" inputMode="numeric" className="input" />
              <input name="city" required autoComplete="address-level2" placeholder="Ville" className="input" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select name="country" defaultValue="FR" autoComplete="country" className="input">
                <option value="FR">France métropolitaine</option>
                <option value="BE">Belgique</option>
                <option value="LU">Luxembourg</option>
                <option value="CH">Suisse</option>
              </select>
              <input name="phone" type="tel" autoComplete="tel" placeholder="Téléphone (pour le transporteur)" className="input" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="accent-night" /> 🎁 C&apos;est un cadeau (message imprimé, sans prix dans le colis)
            </label>
            {gift && <textarea name="giftMessage" maxLength={300} rows={3} placeholder="Votre message (300 caractères max.)" className="input" />}
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-lg font-semibold">3. Paiement</legend>
            <p className="rounded-xl bg-white p-4 text-sm text-muted">
              Vous serez redirigé·e vers notre page de paiement sécurisée Stripe : carte bancaire, Apple Pay ou Google Pay.
            </p>
          </fieldset>

          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" required className="mt-1 accent-night" /> J&apos;accepte les <Link href="/cgv" target="_blank" className="underline">conditions générales de vente</Link> et la <Link href="/confidentialite" target="_blank" className="underline">politique de confidentialité</Link>.
          </label>

          {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
          <button disabled={state === "loading"} className="btn-primary w-full py-4 text-base">
            {state === "loading" ? "Redirection…" : `Payer ${price(q.total)}`}
          </button>
          <p className="flex items-center justify-center gap-2 text-xs text-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
            Paiement chiffré et sécurisé · {site.trialNights} nuits pour essayer
          </p>
        </form>

        <aside className="h-fit space-y-5 rounded-3xl bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-sans text-lg font-semibold">Récapitulatif</h2>
          <ul className="space-y-4">
            {q.lines.map((l) => {
              const p = getProduct(l.slug)!;
              return (
                <li key={l.slug} className="flex items-center gap-3">
                  <div className="relative">
                    <ProductArt product={p} className="aspect-square w-14 rounded-lg" />
                    <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-night text-[11px] text-sand">{l.qty}</span>
                  </div>
                  <span className="flex-1 text-sm">{p.name}</span>
                  <span className="text-sm font-medium">{price(l.total)}</span>
                </li>
              );
            })}
          </ul>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setCodeError(applyCode(codeInput) ? "" : "Code invalide");
            }}
          >
            <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Code promo" aria-label="Code promo" className="input" />
            <button className="btn-ghost px-4">Appliquer</button>
          </form>
          {codeError && <p className="-mt-3 text-xs text-red-700">{codeError}</p>}

          <FreeShippingBar amount={q.subtotal - q.discount} />

          <div className="space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><span>Sous-total</span><span>{price(q.subtotal)}</span></div>
            {q.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Code {q.discountCode} <button type="button" onClick={() => applyCode(null)} className="ml-1 text-xs underline">retirer</button></span>
                <span>−{price(q.discount)}</span>
              </div>
            )}
            <div className="flex justify-between"><span>Livraison Colissimo suivi</span><span>{q.shipping === 0 ? "Offerte" : price(q.shipping)}</span></div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><span>Total TTC</span><span>{price(q.total)}</span></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
