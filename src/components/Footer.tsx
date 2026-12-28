import Link from "next/link";
import { site } from "@/lib/site";
import { NewsletterForm } from "./NewsletterForm";

export function Footer() {
  return (
    <footer className="mt-24 bg-night text-sand">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl">{site.name}<span className="text-gold">.</span></p>
          <p className="mt-3 max-w-sm text-sm text-sand/70">Des rituels simples pour des nuits plus profondes. Recevez nos conseils sommeil et {site.welcomePercent} % sur votre première commande.</p>
          <div className="mt-6 max-w-sm"><NewsletterForm dark source="footer" /></div>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-sand/50">Boutique</p>
          <ul className="space-y-2 text-sm text-sand/80">
            <li><Link href="/boutique" className="hover:text-white">Tous les produits</Link></li>
            <li><Link href="/boutique?c=sommeil" className="hover:text-white">Linge & sommeil</Link></li>
            <li><Link href="/boutique?c=aromatherapie" className="hover:text-white">Aromathérapie</Link></li>
            <li><Link href="/boutique?c=coffrets" className="hover:text-white">Coffrets cadeaux</Link></li>
            <li><Link href="/musee" className="hover:text-white">Musée virtuel</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-sand/50">Aide</p>
          <ul className="space-y-2 text-sm text-sand/80">
            <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/livraison-retours" className="hover:text-white">Livraison & retours</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link href="/cgv" className="hover:text-white">CGV</Link></li>
            <li><Link href="/mentions-legales" className="hover:text-white">Mentions légales</Link></li>
            <li><Link href="/confidentialite" className="hover:text-white">Confidentialité</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-sand/50 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} {site.name}. Tous droits réservés.</p>
          <p>Paiement sécurisé · Visa · Mastercard · CB · Apple Pay · Google Pay</p>
        </div>
      </div>
    </footer>
  );
}
