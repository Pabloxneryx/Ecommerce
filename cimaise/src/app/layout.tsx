import type { Metadata } from "next";
import { EB_Garamond, Hanken_Grotesk, Syne } from "next/font/google";
import "./globals.css";
import { config } from "@/lib/config";

const hanken = Hanken_Grotesk({ variable: "--hanken", subsets: ["latin", "latin-ext"] });
const syne = Syne({ variable: "--syne", subsets: ["latin", "latin-ext"] });
const garamond = EB_Garamond({ variable: "--garamond", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  metadataBase: new URL(config.url),
  title: { default: `${config.name}, votre site d'artiste`, template: `%s · ${config.name}` },
  description: config.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: config.name },
  robots: process.env.NOINDEX === "1" ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${hanken.variable} ${syne.variable} ${garamond.variable}`}>
      <body>{children}</body>
    </html>
  );
}
