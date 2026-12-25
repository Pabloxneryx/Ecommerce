import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/actions/account";
import { setPublished } from "@/actions/studio";
import { requireUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { getOwnSite } from "@/lib/data";
import { q } from "@/lib/db";
import { SpaceNav } from "@/components/SpaceNav";

export const metadata: Metadata = { title: { default: "Mon espace", template: "%s · Mon espace" }, robots: { index: false } };

export default async function Layout({ children }: LayoutProps<"/espace">) {
  const user = await requireUser();
  const site = await getOwnSite(user.id);
  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from messages where user_id = $1 and not read", [user.id]);
  const url = siteUrl(site.slug);
  return (
    <div className="wrap page">
      <div className="space-head">
        <div>
          <p className="space-name">{site.name}</p>
          {site.suspended ? <p className="err">Votre site est suspendu par la modération.</p>
            : site.published ? <p>En ligne : <a href={url} target="_blank">{url.replace(/^https?:\/\//, "")}</a></p>
            : <p>Brouillon, visible par vous seul. <Link href={`/a/${site.slug}`}>Voir l&apos;aperçu</Link></p>}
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
