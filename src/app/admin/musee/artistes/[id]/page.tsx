import { notFound } from "next/navigation";
import { ArtistForm } from "@/components/museum/admin/ArtistForm";
import { DeleteForm } from "@/components/museum/admin/forms";
import { listArtists } from "@/lib/museum/data";
import { requireMuseumAdmin } from "@/lib/museum/require";
import { deleteArtist } from "../../actions";

export const metadata = { title: "Modifier un artiste" };

export default async function ArtistAdminPage({ params }: PageProps<"/admin/musee/artistes/[id]">) {
  await requireMuseumAdmin();
  const { id } = await params;
  const artist = (await listArtists()).find((a) => a.id === id);
  if (!artist) notFound();
  return (
    <>
      <h1 className="mb-8 text-4xl">{artist.name}</h1>
      <ArtistForm artist={artist} />
      <div className="mt-14 border-t border-line-m pt-5"><DeleteForm action={deleteArtist} fields={{ id }} label="Supprimer cet artiste" message={`Supprimer ${artist.name} ? Ses œuvres sont conservées, sans artiste attribué.`} /></div>
    </>
  );
}
