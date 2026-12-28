import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/actions/account";
import { setPublished } from "@/actions/studio";
import { requireUser } from "@/lib/auth";
import { config, siteUrl } from "@/lib/config";
import { getOwnSite } from "@/lib/data";
import { q } from "@/lib/db";
import { formatDate } from "@/lib/options";
import { SpaceNav } from "@/components/SpaceNav";

export const metadata: Metadata = { title: { default: "Mon espace", template: "%s · Mon espace" }, robots: { index: false } };

export default async function Layout({ children }: LayoutProps<"/espace">) {
  const user = await requireUser();
  const site = await getOwnSite(user.id);
  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from messages where user_id = $1 and not read", [user.id]);
  const [late] = await q<{ until: Date }>("select (paid_until + time '12:00') at time zone 'UTC' as until from members where user_id = $1 and paid_until < (now() at time zone 'Europe/Paris')::date", [user.id]);
  const url = siteUrl(site.slug);
  return (
    <div className="wrap page">
      <div className="space-head">
        <div>
          <p className="space-name">{site.name}</p>
          {site.suspended ? <p className="err">Votre site est suspendu par la modération.</p>
            : !site.active ? <p className="err">Votre cotisation à {config.association} n&apos;est plus à jour : votre site est masqué au public. Rien n&apos;est effacé, il reviendra après votre renouvellement.</p>
            : site.published ? <p>En ligne : <a href={url} target="_blank">{url.replace(/^https?:\/\//, "")}</a></p>
            : <p>Brouillon, visible par vous seul. <Link href={`/a/${site.slug}`}>Voir l&apos;aperçu</Link></p>}
          {late && site.active && <p className="err">Cotisation terminée le {formatDate(late.until)} : renouvelez-la pour garder votre site en ligne.</p>}
        </div>
        <form action={setPublished}>
          <input type="hidden" name="published" value={site.published ? "0" : "1"} />
          <button className={site.published ? "btn ghost" : "btn"}>{site.published ? "Mettre hors ligne" : "Mettre en ligne"}</button>
        </form>
      </div>
      <div className="space-nav">
        <SpaceNav unread={n} admin={user.is_admin} />
        <form action={signOut}><button className="link">Se déconnecter</button></form>
      </div>
      {children}
    </div>
  );
}
