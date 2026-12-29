import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getPosts } from "@/lib/data";
import { q } from "@/lib/db";
import { formatStamp } from "@/lib/i18n";
import { mailWorks } from "@/lib/mail";

export const metadata: Metadata = { title: "Actualités" };

export default async function Page() {
  const user = await requireUser();
  const [posts, [{ n }]] = await Promise.all([getPosts(user.id, true), q<{ n: number }>("select count(*)::int as n from followers where user_id = $1 and confirmed", [user.id])]);
  return (
    <>
      <div className="head"><h1>Actualités</h1><Link className="btn" href="/espace/actualites/nouvelle">Écrire une actualité</Link></div>
      <p>{mailWorks ? n ? `${n} personne${n > 1 ? "s suivent" : " suit"} vos actualités par e-mail.` : "Personne ne vous suit encore par e-mail. Le formulaire est sur vos pages À propos et Actualités." : "L'abonnement par e-mail n'est pas encore activé sur la plateforme."}</p>
      {!posts.length && <p className="empty">Une photo d&apos;atelier, une œuvre en cours, une rencontre : la page Actualités apparaît sur votre site dès la première publication.</p>}
      <ul className="rows">
        {posts.map((p) => <li key={p.id}>{p.images[0] && <span className="row-pic"><img src={p.images[0].src} alt="" loading="lazy" /></span>}<div className="grow"><Link href={`/espace/actualites/${p.id}`}><strong>{p.title}</strong></Link><p>{formatStamp(p.created_at)}{!p.visible && ", masquée"}{p.sent_at && ", envoyée aux abonnés"}</p></div></li>)}
      </ul>
    </>
  );
}
