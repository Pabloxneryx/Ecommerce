import Link from "next/link";
import { StatueBand, statuesOf } from "@/components/museum/StatueBand";
import { WallElevation, bestWall } from "@/components/museum/WallElevation";
import { exhibitedArtists, getSettings, listPublished } from "@/lib/museum/data";
import { wallTone } from "@/lib/museum/environments";
import type { Exhibition } from "@/lib/museum/types";

const count = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
const summary = (e: Exhibition) => `${count(e.rooms.length, "salle", "salles")}, ${count(Object.keys(e.works).length, "œuvre", "œuvres")}`;

export default async function MuseumHome() {
  const [settings, expos, artists] = await Promise.all([getSettings(), listPublished(), exhibitedArtists()]);
  return (
    <>
      <div className="grid gap-x-12 gap-y-5 px-5 pb-12 pt-8 sm:px-8 sm:pt-14 md:grid-cols-[1.6fr_1fr] md:items-end">
        <h1 className="text-5xl sm:text-6xl lg:text-7xl">{settings.name}</h1>
        <p className="max-w-md text-lg leading-relaxed">{settings.intro}</p>
      </div>

      <section id="expositions" aria-label="Expositions" className="space-y-16 scroll-mt-6">
        {expos.map((e, i) => {
          const wall = bestWall(e);
          const statues = statuesOf(e.rooms, e.works);
          const band = `w-full ${i === 0 ? "h-[62vh] min-h-80" : "h-[48vh] min-h-72"}`;
          return (
            <article key={e.id}>
              <Link href={`/musee/expositions/${e.slug}`} className="group block" aria-label={e.title}>
                {wall
                  ? <WallElevation expo={e} {...wall} className={`block ${band}`} />
                  : statues.length ? <StatueBand works={statues} className={band} />
                  : <div className="h-40" style={{ background: e.rooms[0] ? wallTone(e.rooms[0]) : "#c3cbc9" }} />}
              </Link>
              <div className="grid gap-x-12 gap-y-4 px-5 pt-6 sm:px-8 md:grid-cols-[1.6fr_1fr]">
                <div>
                  <h2 className="text-3xl sm:text-5xl"><Link href={`/musee/expositions/${e.slug}`} className="hover:text-signal">{e.title}</Link></h2>
                  {e.subtitle && <p className="mt-2 text-lg text-mute-m">{e.subtitle}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 self-start">
                  <Link href={`/musee/expositions/${e.slug}/visite`} className="m-btn">Entrer dans l&apos;exposition</Link>
                  <p className="text-sm text-mute-m">{summary(e)}</p>
                </div>
              </div>
            </article>
          );
        })}
        {expos.length === 0 && <p className="mx-5 border-y border-line-m py-16 text-lg sm:mx-8">Aucune exposition n&apos;est ouverte pour le moment. Revenez bientôt.</p>}
      </section>

      {artists.length > 0 && (
        <section id="artistes" className="mt-24 px-5 sm:px-8">
          <h2 className="text-3xl">Artistes exposés</h2>
          <ul className="mt-6 grid border-t border-line-m sm:grid-cols-2 sm:gap-x-12">
            {artists.map((a) => (
              <li key={a.id} className="border-b border-line-m">
                <Link href={`/musee/artistes/${a.slug}`} className="flex items-baseline justify-between gap-4 py-3.5 hover:text-signal">
                  <span className="text-lg font-semibold">{a.name}</span>
                  <span className="text-right text-sm text-mute-m">{[a.country, a.dates].filter(Boolean).join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
