"use client";

import { useCart } from "./cart";

export function QuickAdd({ slug }: { slug: string }) {
  const { add } = useCart();
  return (
    <button onClick={() => add(slug)} className="btn-ghost mt-4 w-full py-2.5">
      Ajouter au panier
    </button>
  );
}
