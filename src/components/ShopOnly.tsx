"use client";

import { usePathname } from "next/navigation";

/** Le musée a sa propre mise en page : l'habillage de la boutique y est masqué. */
export function ShopOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return /^\/(admin\/)?musee(\/|$)/.test(path) ? null : children;
}
