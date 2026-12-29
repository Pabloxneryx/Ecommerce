import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getCollectives } from "@/lib/data";

export const metadata: Metadata = { title: "Composer une exposition", robots: { index: false } };

export default async function Page() {
  await requireAdmin();
  const list = await getCollectives(true);
  return (
    <div className="wrap page">
      <div className="head"><h1>Expositions collectives</h1><Link className="btn" href="/composer/nouvelle">Composer une exposition</Link></div>
      {!list.length && <p className="empty">Réunissez des œuvres de plusieurs adhérents autour d&apos;une idée : elles gardent leur cartel et renvoient vers le site de chaque artiste.</p>}
      <ul className="rows">{list.map((c) => <li key={c.id}><div className="grow"><Link href={`/composer/${c.id}`}><strong>{c.title}</strong></Link><p>{c.count} œuvre{c.count > 1 ? "s" : ""}, thème {c.theme}</p></div>{c.published ? <Link href={`/expositions/${c.slug}`}>Voir</Link> : <span>Brouillon</span>}</li>)}</ul>
    </div>
  );
}
