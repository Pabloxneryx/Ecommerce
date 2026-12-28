import type { Metadata } from "next";
import Link from "next/link";
import { museumFont } from "@/components/museum/font";
import { AdminNav } from "@/components/museum/admin/AdminNav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Administration du musée", template: "%s · Administration du musée" }, robots: { index: false, follow: false } };

export default function MuseumAdminLayout({ children }: LayoutProps<"/admin/musee">) {
  return (
    <div className={`musee ${museumFont.variable} min-h-dvh`} style={{ fontFamily: "var(--font-musee)" }}>
      <header className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line-m bg-white px-5 sm:px-8">
        <AdminNav />
        <p className="ml-auto flex gap-5 py-2 text-sm text-mute-m"><Link href="/musee" className="hover:text-signal">Voir le musée</Link><Link href="/admin" className="hover:text-signal">Boutique</Link></p>
      </header>
      <div className="px-5 pb-24 pt-8 sm:px-8">{children}</div>
    </div>
  );
}
