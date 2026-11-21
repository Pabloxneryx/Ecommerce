import Link from "next/link";
import { products, getProduct, getProducts, bundleValue } from "@/lib/products";
import { site } from "@/lib/site";
import { price } from "@/lib/format";
import { generalFaq } from "@/lib/content";
import { ProductCard } from "@/components/ProductCard";
import { ProductArt } from "@/components/ProductArt";
import { Faq, faqJsonLd } from "@/components/Faq";
import { NewsletterForm } from "@/components/NewsletterForm";

export default function Home() {
  const hero = getProduct("masque-soie-murier")!;
  const bestsellers = getProducts(["masque-soie-murier", "brume-oreiller-lavande", "couverture-lestee", "lampe-reveil-lumiere"]);
  const coffret = getProduct("coffret-rituel-nuit")!;
  const coffretValue = bundleValue(coffret)!;

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-2 md:pt-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">{site.tagline}</p>
          <h1 className="mt-4 text-5xl leading-[1.05] text-night sm:text-6xl">Des nuits plus profondes commencent par un rituel.</h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/75">
            Soie de mûrier, aromathérapie et lumière naturelle : des objets simples et beaux pour dire à votre corps qu&apos;il est l&apos;heure de dormir.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/boutique" className="btn-primary">Découvrir la boutique</Link>
            <Link href={`/produits/${coffret.slug}`} className="btn-ghost">Offrir un coffret</Link>
          </div>
          <ul className="mt-10 grid max-w-md grid-cols-3 gap-4 text-xs text-muted">
            <li><strong className="block text-base text-night">{site.trialNights} nuits</strong>pour essayer</li>
            <li><strong className="block text-base text-night">24 h</strong>expédition</li>
            <li><strong className="block text-base text-night">Offerte</strong>dès {price(site.freeShippingThreshold)}</li>
          </ul>
        </div>
        <Link href={`/produits/${hero.slug}`} className="group relative block overflow-hidden rounded-[2rem] shadow-xl shadow-night/10">
          <ProductArt product={hero} className="aspect-square w-full transition duration-700 group-hover:scale-[1.02]" />
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl bg-sand/95 px-5 py-4 backdrop-blur">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted">Best-seller</p>
              <p className="font-medium">{hero.name}</p>
            </div>
            <span className="font-semibold">{price(hero.price)}</span>
          </div>
        </Link>
      </section>

      {/* Bénéfices */}
      <section className="border-y border-line bg-white/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            ["🌙", "Matières nobles", "Soie de mûrier 6A, céramique, cire de soja, plantes bio."],
            ["🧪", "Formulé en France", "Brumes et bougies fabriquées par des ateliers français."],
            ["↩︎", `${site.trialNights} nuits pour essayer`, "Pas convaincu·e ? Retour gratuit, remboursement rapide."],
            ["🎁", "Prêt à offrir", "Message cadeau imprimé et colis sans prix."],
          ].map(([icon, title, text]) => (
            <div key={title} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sand-2 text-lg" aria-hidden>{icon}</span>
              <div>
                <p className="font-medium text-night">{title}</p>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Best-sellers */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Les essentiels</p>
            <h2 className="mt-2 text-4xl text-night">Nos best-sellers</h2>
          </div>
          <Link href="/boutique" className="hidden text-sm underline underline-offset-4 sm:block">Tout voir ({products.length})</Link>
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {bestsellers.map((p, i) => <ProductCard key={p.slug} product={p} priority={i < 2} />)}
        </div>
      </section>

      {/* Rituel en 3 étapes */}
      <section className="bg-night text-sand">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">La méthode Nocéa</p>
          <h2 className="mt-2 max-w-xl text-4xl">Un rituel de 20 minutes, chaque soir à la même heure.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              ["Ralentir", "Lumières tamisées, écrans rangés et une infusion Nuit Calme, une heure avant le coucher.", "infusion-nuit-calme"],
              ["Signaler", "Trois pulvérisations de brume sur l'oreiller : votre cerveau associe l'odeur au sommeil.", "brume-oreiller-lavande"],
              ["Plonger", "Le noir complet du masque en soie et le silence des bouchons en silicone.", "masque-soie-murier"],
            ].map(([title, text, slug], i) => (
              <li key={title}>
                <span className="font-display text-6xl text-gold/60">0{i + 1}</span>
                <h3 className="mt-2 text-2xl">{title}</h3>
                <p className="mt-3 leading-relaxed text-sand/70">{text}</p>
                <Link href={`/produits/${slug}`} className="mt-4 inline-block text-sm text-gold underline underline-offset-4">{getProduct(slug)!.name} →</Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Coffret */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
        <Link href={`/produits/${coffret.slug}`} className="block overflow-hidden rounded-[2rem]">
          <ProductArt product={coffret} className="aspect-[5/4] w-full" />
        </Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">L&apos;idée cadeau</p>
          <h2 className="mt-2 text-4xl text-night">{coffret.name}</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink/75">{coffret.description[0]}</p>
          <p className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-semibold">{price(coffret.price)}</span>
            <span className="text-sm text-emerald-700">soit {price(coffretValue - coffret.price)} d&apos;économie vs. à l&apos;unité</span>
          </p>
          <Link href={`/produits/${coffret.slug}`} className="btn-primary mt-8">Voir le coffret</Link>
        </div>
      </section>

      {/* FAQ + newsletter */}
      <section className="mx-auto grid max-w-6xl gap-16 px-4 py-12 sm:px-6 md:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="text-4xl text-night">Questions fréquentes</h2>
          <p className="mt-4 text-ink/75">Une autre question ? Écrivez-nous à <a className="underline" href={`mailto:${site.email}`}>{site.email}</a>, nous répondons sous 24 h ouvrées.</p>
          <div className="mt-10 rounded-3xl bg-white p-8">
            <p className="font-display text-2xl text-night">−{site.welcomePercent} % sur votre première commande</p>
            <p className="mb-5 mt-2 text-sm text-muted">Et nos conseils pour mieux dormir, une fois par mois.</p>
            <NewsletterForm source="home" />
          </div>
        </div>
        <Faq items={generalFaq.slice(0, 5)} />
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(generalFaq.slice(0, 5))) }} />
    </>
  );
}
