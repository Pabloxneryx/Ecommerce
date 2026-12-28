"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  ["/admin/musee", "Expositions"],
  ["/admin/musee/oeuvres", "Œuvres"],
  ["/admin/musee/artistes", "Artistes"],
  ["/admin/musee/reglages", "Réglages"],
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="-mx-2 flex flex-wrap text-sm font-semibold">
      {items.map(([href, label]) => {
        const on = href === "/admin/musee" ? path === href || path.startsWith(`${href}/expositions`) : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`border-b-2 px-2 py-4 sm:px-3 ${on ? "border-ink-m" : "border-transparent text-mute-m hover:text-ink-m"}`}>{label}</Link>;
      })}
    </nav>
  );
}
