import Link from "next/link";
import { listArtists, listWorks } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";

export const metadata = { title: "Artistes" };

export default async function ArtistsPage() {
  await requireMuseumAdmin();
  const [artists, works] = await Promise.all([listArtists(), listWorks()]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl">Artistes</h1>
        <Link href="/admin/musee/artistes/nouveau" className="m-btn">Ajouter un artiste</Link>
      </div>
      {artists.length === 0 && <p className="mt-10 border-y border-line-m py-12">Aucun artiste pour le moment.</p>}
      <ul className="mt-8 border-t border-line-m">
        {artists.map((a) => {
          const n = works.filter((w) => w.artistId === a.id).length;
          return (
            <li key={a.id} className="border-b border-line-m">
              <Link href={`/admin/musee/artistes/${a.id}`} className="grid gap-x-6 py-3.5 hover:text-signal sm:grid-cols-[1.5fr_1fr_auto] sm:items-baseline">
                <span className="text-lg font-semibold">{a.name}</span>
                <span className="text-sm text-mute-m">{[a.country, a.dates].filter(Boolean).join(", ")}</span>
                <span className="text-sm tabular-nums">{n} œuvre{n > 1 ? "s" : ""}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
