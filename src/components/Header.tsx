"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "./cart";
import { site } from "@/lib/site";
import { price } from "@/lib/format";

const nav = [
  { href: "/boutique", label: "Boutique" },
  { href: "/boutique?c=coffrets", label: "Coffrets cadeaux" },
  { href: "/a-propos", label: "Notre histoire" },
  { href: "/faq", label: "FAQ" },
];

export function Header() {
  const { count, setOpen, ready } = useCart();
  const [menu, setMenu] = useState(false);
  return (
    <>
      <div className="bg-night px-4 py-2 text-center text-xs tracking-wide text-sand">
        Livraison offerte dès {price(site.freeShippingThreshold)} · {site.trialNights} nuits pour essayer · Expédié sous 24 h
      </div>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-sand/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button className="-ml-2 p-2 md:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <Link href="/" className="font-display text-2xl tracking-tight text-night">
            {site.name}
            <span className="ml-1 text-gold">.</span>
          </Link>
          <nav className="hidden gap-8 text-sm md:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="text-ink/80 transition hover:text-night">{n.label}</Link>
            ))}
          </nav>
          <button onClick={() => setOpen(true)} className="relative -mr-2 rounded-full p-2 hover:bg-sand-2" aria-label={`Ouvrir le panier (${count} article${count > 1 ? "s" : ""})`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 8h12l-1 12H7L6 8z" /><path d="M9 8V6a3 3 0 016 0v2" /></svg>
            {ready && count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-night">{count}</span>
            )}
          </button>
        </div>
        {menu && (
          <nav className="border-t border-line px-4 py-3 md:hidden">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMenu(false)} className="block py-3 text-base">{n.label}</Link>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
