import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";
import { CartProvider } from "@/components/cart";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { WelcomePopup } from "@/components/WelcomePopup";
import { ShopOnly } from "@/components/ShopOnly";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} · ${site.tagline} pour mieux dormir`, template: `%s · ${site.name}` },
  description: site.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: site.name },
  robots: process.env.NOINDEX === "1" ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { themeColor: "#1c2042" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    email: site.email,
  };
  return (
    <html lang="fr" className={`${inter.variable} ${fraunces.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded focus:bg-white focus:px-4 focus:py-2">Aller au contenu</a>
        <CartProvider>
          <ShopOnly><Header /></ShopOnly>
          <main id="contenu" className="flex-1">{children}</main>
          <ShopOnly>
            <Footer />
            <CartDrawer />
            <WelcomePopup />
          </ShopOnly>
        </CartProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </body>
    </html>
  );
}
