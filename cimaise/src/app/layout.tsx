import type { Metadata } from "next";
import { Anton, Bodoni_Moda, Caveat, DM_Mono, EB_Garamond, Hanken_Grotesk, Syne } from "next/font/google";
import "./globals.css";
import { config } from "@/lib/config";

const hanken = Hanken_Grotesk({ variable: "--hanken", subsets: ["latin", "latin-ext"] });
const syne = Syne({ variable: "--syne", subsets: ["latin", "latin-ext"] });
// Caractères des sites d'artistes : chargés seulement par les pages qui les affichent.
const garamond = EB_Garamond({ variable: "--garamond", subsets: ["latin", "latin-ext"], preload: false });
const bodoni = Bodoni_Moda({ variable: "--bodoni", subsets: ["latin", "latin-ext"], preload: false });
const anton = Anton({ variable: "--anton", weight: "400", subsets: ["latin", "latin-ext"], preload: false });
const mono = DM_Mono({ variable: "--mono", weight: ["400", "500"], subsets: ["latin", "latin-ext"], preload: false });
const caveat = Caveat({ variable: "--caveat", subsets: ["latin", "latin-ext"], preload: false });
const fonts = [hanken, syne, garamond, bodoni, anton, mono, caveat].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(config.url),
  title: { default: `${config.name}, votre site d'artiste`, template: `%s · ${config.name}` },
  description: config.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: config.name },
  robots: process.env.NOINDEX === "1" ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
