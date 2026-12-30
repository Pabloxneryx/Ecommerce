import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatueBand, statuesOf } from "@/components/museum/StatueBand";
import { WallElevation, bestWall } from "@/components/museum/WallElevation";
import { WorkFigure } from "@/components/museum/WorkFigure";
import { getPublished, listArtists } from "@/lib/museum/data";
import { wallTone } from "@/lib/museum/environments";
import { tour } from "@/lib/museum/layout";
import { imageUrl } from "@/lib/museum/types";

export async function generateMetadata({ params }: PageProps<"/musee/expositions/[slug]">): Promise<Metadata> {
  const expo = await getPublished((await params).slug);
  if (!expo) return {};
  const first = tour(expo)[0]?.work;
  return { title: expo.title, description: expo.intro.slice(0, 160) || expo.subtitle, openGraph: { title: expo.title, images: first ? [imageUrl(first.image)] : undefined } };
}

export default async function ExhibitionPage({ params }: PageProps<"/musee/expositions/[slug]">) {
  const expo = await getPublished((await params).slug);
  if (!expo) notFound();
  const artist = expo.artistId ? (await listArtists()).find((a) => a.id === expo.artistId) : undefined;
  const wall = bestWall(expo);
  const statues = statuesOf(expo.rooms, expo.works);
  const stops = tour(expo);
  const visit = `/musee/expositions/${expo.slug}/visite`;
  return (
    <>
      {(wall || statues.length > 0) && <Link href={visit} aria-label="Entrer dans l'exposition" className="block">{wall ? <WallElevation expo={expo} {...wall} className="block h-[56vh] min-h-72 w-full" /> : <StatueBand works={statues} className="h-[56vh] min-h-72 w-full" />}</Link>}
      <div className="grid gap-x-12 gap-y-8 px-5 pt-8 sm:px-8 md:grid-cols-[1.6fr_1fr]">
        <div>
          <h1 className="text-4xl sm:text-6xl">{expo.title}</h1>
          {expo.subtitle && <p className="mt-3 text-xl text-mute-m">{expo.subtitle}</p>}
          <Link href={visit} className="m-btn mt-7">Entrer dans l&apos;exposition</Link>
        </div>
        <div className="max-w-prose space-y-6">
          <p className="whitespace-pre-line text-lg leading-relaxed">{expo.intro}</p>
          {artist && artist.bio && (
            <div className="border-t border-line-m pt-5 leading-relaxed">
              <h2 className="text-xl"><Link href={`/musee/artistes/${artist.slug}`} className="hover:text-signal">{artist.name}</Link></h2>
              <p className="mt-2 whitespace-pre-line">{artist.bio}</p>
            </div>
          )}
        </div>
      </div>
      {expo.rooms.map((room, i) => (
        <section key={room.id} className="mt-20 px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-3 border-t-8 pt-5" style={{ borderColor: wallTone(room) }}>
            <div className="max-w-2xl">
              <h2 className="text-3xl">{i + 1}. {room.name}</h2>
              {room.text && <p className="mt-3 whitespace-pre-line leading-relaxed">{room.text}</p>}
            </div>
            <Link href={`${visit}?salle=${i + 1}`} className="text-sm font-semibold underline underline-offset-4 hover:text-signal">Visiter cette salle</Link>
          </div>
          <div className="mt-8 columns-1 gap-8 sm:columns-2 lg:columns-3">
            {stops.filter((s) => s.room === i).map((s) => <div key={s.work.id} className="mb-10 break-inside-avoid"><WorkFigure work={s.work} showArtist={expo.kind === "selection"} /></div>)}
          </div>
        </section>
      ))}
    </>
  );
}
