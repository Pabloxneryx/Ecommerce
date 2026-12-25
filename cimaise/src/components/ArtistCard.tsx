import { siteUrl } from "@/lib/config";
import type { ListedArtist } from "@/lib/data";

export function ArtistCard({ a }: { a: ListedArtist }) {
  return (
    <a href={siteUrl(a.slug)} className="artist">
      <div className="cover">{a.cover && <img src={a.cover.src} width={a.cover.width} height={a.cover.height} alt="" loading="lazy" />}</div>
      <strong>{a.name}</strong>
      <span>{[a.discipline, a.city].filter(Boolean).join(", ")}</span>
      <span>{a.count} œuvre{a.count > 1 ? "s" : ""}</span>
    </a>
  );
}
