import type { Metadata } from "next";
import { Faq, faqJsonLd } from "@/components/Faq";
import { generalFaq } from "@/lib/content";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Questions fréquentes", description: "Livraison, retours, essai de 30 nuits, paiement : toutes les réponses.", alternates: { canonical: "/faq" } };

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-5xl text-night">Questions fréquentes</h1>
      <p className="mb-10 mt-4 text-ink/75">Vous ne trouvez pas votre réponse ? <a className="underline" href={`mailto:${site.email}`}>{site.email}</a></p>
      <Faq items={generalFaq} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(generalFaq)) }} />
    </div>
  );
}
