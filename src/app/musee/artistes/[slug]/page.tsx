import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkFigure } from "@/components/museum/WorkFigure";
import { exhibitedArtists, exhibitedWorks, listPublished } from "@/lib/museum/data";

const find = async (slug: string) => (await exhibitedArtists()).find((a) => a.slug === slug);

export async function generateMetadata({ params }: PageProps<"/musee/artistes/[slug]">): Promise<Metadata> {
  const artist = await find((await params).slug);
  return artist ? { title: artist.name, description: artist.bio.slice(0, 160) } : {};
}

export default async function ArtistPage({ params }: PageProps<"/musee/artistes/[slug]">) {
  const artist = await find((await params).slug);
  if (!artist) notFound();
  const works = await exhibitedWorks(artist.id);
  const expos = (await listPublished()).filter((e) => Object.values(e.works).some((w) => w.artistId === artist.id));
  return (
    <div className="px-5 pt-8 sm:px-8 sm:pt-14">
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-[1.6fr_1fr]">
        <div>
          <h1 className="text-5xl sm:text-6xl">{artist.name}</h1>
          <p className="mt-3 text-xl text-mute-m">{[artist.country, artist.dates].filter(Boolean).join(", ")}</p>
        </div>
        <div className="max-w-prose space-y-5">
          <p className="whitespace-pre-line text-lg leading-relaxed">{artist.bio}</p>
          <div className="border-t border-line-m pt-4">
            <p className="text-sm text-mute-m">À voir dans</p>
            <ul className="mt-1">{expos.map((e) => <li key={e.id}><Link href={`/musee/expositions/${e.slug}`} className="font-semibold underline underline-offset-4 hover:text-signal">{e.title}</Link></li>)}</ul>
          </div>
        </div>
      </div>
      <div className="mt-14 columns-1 gap-8 border-t border-line-m pt-10 sm:columns-2 lg:columns-3">
        {works.map((w) => <div key={w.id} className="mb-10 break-inside-avoid"><WorkFigure work={w} showArtist={false} /></div>)}
      </div>
    </div>
  );
}
