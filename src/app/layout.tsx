import type { Metadata, Viewport } from "next";
import "./globals.css";
import { museumFont } from "@/components/museum/font";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Musée virtuel", template: "%s · Musée virtuel" },
  robots: process.env.NOINDEX === "1" ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { themeColor: "#edf0ee" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${museumFont.variable} h-full`}>
      <body className="musee flex min-h-full flex-col">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-white focus:px-4 focus:py-2">Aller au contenu</a>
        <main id="contenu" className="flex-1">{children}</main>
      </body>
    </html>
  );
}
