import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { products, getProduct, getProducts, bundleValue, categories } from "@/lib/products";
import { site } from "@/lib/site";
import { price } from "@/lib/format";
import { getApprovedReviews } from "@/lib/db";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { Faq, faqJsonLd } from "@/components/Faq";
import { BuyBox } from "./BuyBox";
import { ReviewForm } from "./ReviewForm";
import { Stars } from "@/components/Stars";

// Pages pré-générées ; les avis approuvés sont rafraîchis toutes les 10 minutes.
export const revalidate = 600;

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/produits/[slug]">): Promise<Metadata> {
  const p = getProduct((await params).slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.short} ${p.benefits[0]}. ${price(p.price)}, livraison offerte dès ${price(site.freeShippingThreshold)}.`,
    alternates: { canonical: `/produits/${p.slug}` },
    keywords: p.keywords,
    openGraph: { title: p.name, description: p.short, type: "website" },
  };
}

export default async function ProductPage({ params }: PageProps<"/produits/[slug]">) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const reviews = await getApprovedReviews(p.slug);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const related = getProducts(p.pairsWith);
  const bundleItems = p.bundleOf ? getProducts(p.bundleOf) : [];
  const value = bundleValue(p);
  const cat = categories.find((c) => c.slug === p.category)!;
  const faq = [...(p.faq ?? []), [`Et si le produit ne me convient pas ?`, `Vous avez ${site.trialNights} nuits pour essayer. Retour gratuit et remboursement sous 5 jours ouvrés.`] as [string, string]];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description.join(" "),
    sku: p.slug,
    brand: { "@type": "Brand", name: site.name },
    category: cat.label,
    offers: {
      "@type": "Offer",
      price: (p.price / 100).toFixed(2),
      priceCurrency: "EUR",
      availability: "https://schema.org/InStock",
      url: `${site.url}/produits/${p.slug}`,
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(reviews.length > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length },
    }),
  };
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: site.url },
      { "@type": "ListItem", position: 2, name: cat.label, item: `${site.url}/boutique?c=${cat.slug}` },
      { "@type": "ListItem", position: 3, name: p.name },
    ],
  };

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <nav aria-label="Fil d'Ariane" className="text-xs text-muted">
          <Link href="/" className="hover:underline">Accueil</Link> / <Link href={`/boutique?c=${cat.slug}`} className="hover:underline">{cat.label}</Link> / <span className="text-ink">{p.name}</span>
        </nav>
      </div>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 md:grid-cols-[1.1fr_1fr] md:gap-14">
        <div className="space-y-4 md:sticky md:top-24 md:self-start">
          <div className="overflow-hidden rounded-[2rem]"><ProductArt product={p} className="aspect-square w-full" /></div>
          {bundleItems.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {bundleItems.map((b) => (
                <Link key={b.slug} href={`/produits/${b.slug}`} className="overflow-hidden rounded-2xl" title={b.name}>
                  <ProductArt product={b} className="aspect-square w-full" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          {p.badge && <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">{p.badge}</p>}
          <h1 className="mt-2 text-4xl leading-tight text-night sm:text-5xl">{p.name}</h1>
          {reviews.length > 0 && (
            <a href="#avis" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:underline">
              <Stars value={avg} /> {avg.toFixed(1)} · {reviews.length} avis
            </a>
          )}
          <p className="mt-4 text-lg text-ink/80">{p.short}</p>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-semibold">{price(p.price)}</span>
            <span className="text-sm text-muted">TTC</span>
            {value && <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-800">−{price(value - p.price)} vs. à l&apos;unité</span>}
          </div>

          <ul className="mt-6 space-y-3">
            {p.benefits.map((b) => (
              <li key={b} className="flex gap-3 text-[15px]">
                <svg className="mt-0.5 shrink-0 text-gold" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12l5 5L20 7" /></svg>
                {b}
              </li>
            ))}
          </ul>

          <BuyBox slug={p.slug} name={p.name} priceCents={p.price} />

          <div className="mt-10 space-y-4 text-[15px] leading-relaxed text-ink/80">
            {p.description.map((d) => <p key={d}>{d}</p>)}
          </div>

          {p.ritual && (
            <div className="mt-8 rounded-3xl bg-night p-6 text-sand">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">Le rituel conseillé</p>
              <ol className="mt-3 space-y-2 text-sm">
                {p.ritual.map((r, i) => <li key={r}><span className="mr-2 text-gold">{i + 1}.</span>{r}</li>)}
              </ol>
            </div>
          )}

          <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
            {p.details.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-3">
                <dt className="font-medium">{k}</dt>
                <dd className="text-ink/75">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="mb-8 text-3xl text-night">Souvent associé avec</h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {related.slice(0, 3).map((r) => <ProductCard key={r.slug} product={r} />)}
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-14 px-4 py-12 sm:px-6 md:grid-cols-2">
        <div id="avis">
          <h2 className="text-3xl text-night">Avis clients</h2>
          {reviews.length === 0 ? (
            <p className="mt-4 text-ink/75">Aucun avis pour le moment. Vous avez essayé ce produit ? Partagez votre expérience ci-dessous.</p>
          ) : (
            <ul className="mt-6 space-y-6">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-2xl bg-white p-5">
                  <div className="flex items-center justify-between">
                    <Stars value={r.rating} />
                    <time className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString("fr-FR")}</time>
                  </div>
                  <p className="mt-2 font-medium">{r.title}</p>
                  <p className="mt-1 text-sm text-ink/75">{r.body}</p>
                  <p className="mt-2 text-xs text-muted">{r.author}</p>
                </li>
              ))}
            </ul>
          )}
          <ReviewForm slug={p.slug} />
        </div>
        <div>
          <h2 className="mb-6 text-3xl text-night">Questions fréquentes</h2>
          <Faq items={faq} />
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumbs, faqJsonLd(faq)]) }} />
    </>
  );
}
