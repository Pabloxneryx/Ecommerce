"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { quote, type CartLine, type Quote } from "@/lib/pricing";

type CartCtx = {
  lines: CartLine[];
  count: number;
  q: Quote;
  code: string | null;
  open: boolean;
  ready: boolean;
  setOpen: (v: boolean) => void;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  applyCode: (c: string | null) => boolean;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "nocea-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const v = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le stockage local
        setLines(Array.isArray(v.lines) ? v.lines : []);
        setCode(typeof v.code === "string" ? v.code : null);
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ lines, code }));
    } catch {}
  }, [lines, code, ready]);

  const add = useCallback((slug: string, qty = 1) => {
    setLines((ls) => {
      const found = ls.find((l) => l.slug === slug);
      if (found) return ls.map((l) => (l.slug === slug ? { ...l, qty: Math.min(20, l.qty + qty) } : l));
      return [...ls, { slug, qty }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.slug !== slug) : ls.map((l) => (l.slug === slug ? { ...l, qty: Math.min(20, qty) } : l))));
  }, []);

  const remove = useCallback((slug: string) => setLines((ls) => ls.filter((l) => l.slug !== slug)), []);
  const clear = useCallback(() => {
    setLines([]);
    setCode(null);
  }, []);

  const applyCode = useCallback((c: string | null) => {
    if (!c) {
      setCode(null);
      return true;
    }
    const valid = quote([{ slug: "masque-soie-murier", qty: 1 }], c).discountCode;
    if (valid) setCode(valid);
    return Boolean(valid);
  }, []);

  const value = useMemo<CartCtx>(() => {
    const q = quote(lines, code);
    return {
      lines,
      q,
      code,
      count: q.lines.reduce((s, l) => s + l.qty, 0),
      open,
      ready,
      setOpen,
      add,
      setQty,
      remove,
      clear,
      applyCode,
    };
  }, [lines, code, open, ready, add, setQty, remove, clear, applyCode]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart hors CartProvider");
  return c;
}
