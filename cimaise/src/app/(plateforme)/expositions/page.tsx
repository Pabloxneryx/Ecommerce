import type { Metadata } from "next";
import Link from "next/link";
import { getCollectives } from "@/lib/data";
import { config } from "@/lib/config";
import { PALETTES, THEMES } from "@/lib/themes";

export const metadata: Metadata = { title: "Expositions", description: `Expositions collectives en ligne composées par ${config.association}.` };

export default async function Page() {
  const list = (await getCollectives()).filter((c) => c.count > 0);
  return (
    <div className="wrap page">
      <h1>Expositions</h1>
      <p className="lead">Des œuvres de plusieurs artistes, réunies par {config.association}.</p>
      {!list.length && <p className="empty">Aucune exposition en ce moment. <Link href="/oeuvres">Voir toutes les œuvres</Link></p>}
      <div className="posters">
        {list.map((c) => {
          const look = (THEMES.find((t) => t.label === c.theme) ?? THEMES[0]).look;
          const p = PALETTES[look.palette];
          return <Link key={c.id} href={`/expositions/${c.slug}`} style={{ background: p.bg, color: p.ink, fontFamily: `var(--${look.font === "grotesque" ? "hanken" : look.font})` }}><strong>{c.title}</strong><span>{c.count} œuvre{c.count > 1 ? "s" : ""}</span></Link>;
        })}
      </div>
    </div>
  );
}
