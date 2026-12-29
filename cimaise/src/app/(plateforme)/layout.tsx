import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getUser } from "@/lib/auth";
import { config } from "@/lib/config";

export default async function Layout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  return (
    <>
      <a href="#contenu" className="skip">Aller au contenu</a>
      <header className="top">
        <div className="wrap">
          <div className="brands"><Link href="/" className="brand">{config.name}</Link><Logo /></div>
          <nav aria-label="Principale">
            <Link href="/artistes">Artistes</Link>
            <Link href="/oeuvres">Œuvres</Link>
            <Link href="/expositions">Expositions</Link>
            <Link href="/agenda">Agenda</Link>
            {user ? <Link href="/espace" className="strong">Mon espace</Link> : <>
              <Link href="/connexion">Connexion</Link>
              <Link href="/inscription" className="strong">Créer mon site</Link>
            </>}
          </nav>
        </div>
      </header>
      <main id="contenu">{children}</main>
      <footer className="bottom">
        <div className="wrap">
          <div className="brands"><Link href="/" className="brand">{config.name}</Link><Logo /></div>
          <nav aria-label="Pied de page">
            <Link href="/artistes">Artistes</Link>
            <Link href="/oeuvres">Œuvres</Link>
            <Link href="/expositions">Expositions</Link>
            <Link href="/agenda">Agenda</Link>
            <Link href="/certificat">Vérifier un certificat</Link>
            <Link href="/signaler">Signaler un contenu</Link>
            <Link href="/legal/conditions">Conditions d&apos;utilisation</Link>
            <Link href="/legal/confidentialite">Confidentialité</Link>
            <Link href="/legal/mentions">Mentions légales</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
