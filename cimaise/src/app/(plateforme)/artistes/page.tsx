import type { Metadata } from "next";
import Link from "next/link";
import { ArtistCard } from "@/components/ArtistCard";
import { Filters, Pager, readFilters } from "@/components/Filters";
import { exploreArtists } from "@/lib/data";

export const metadata: Metadata = { title: "Artistes", description: "Les artistes visuels hébergés, par discipline et par ville." };

export default async function Page({ searchParams }: PageProps<"/artistes">) {
  const f = readFilters(await searchParams);
  const { artists, more } = await exploreArtists(f);
  return (
    <div className="wrap page">
      <h1>Artistes</h1>
      <Filters f={f} path="/artistes" />
      {artists.length ? <div className="artists">{artists.map((a) => <ArtistCard key={a.slug} a={a} />)}</div>
        : <p className="empty">{f.q || f.discipline ? "Aucun artiste ne correspond à cette recherche." : <>Aucun site n&apos;est encore en ligne. <Link href="/inscription">Ouvrez le premier</Link>.</>}</p>}
      <Pager f={f} path="/artistes" more={more} />
    </div>
  );
}
