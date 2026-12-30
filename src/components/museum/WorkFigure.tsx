import { dimensions, imageUrl, type Work } from "@/lib/museum/types";

export function WorkFigure({ work, showArtist = true }: { work: Work; showArtist?: boolean }) {
  return (
    <figure>
      {/* Images déjà redimensionnées : pas besoin de l'optimiseur de Next.js. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl(work.image, "small")} alt={[work.title, work.artistName].filter(Boolean).join(", ")} loading="lazy" className="w-full object-cover" style={{ aspectRatio: work.kind === "sculpture" ? 0.8 : work.widthCm / work.heightCm }} />
      <figcaption className="mt-3 text-sm leading-relaxed">
        <span className="block text-base font-semibold leading-snug">{work.title}</span>
        {showArtist && work.artistName && <span className="block">{work.artistName}</span>}
        <span className="block text-mute-m">{[work.year, work.technique, dimensions(work)].filter(Boolean).join(", ")}</span>
        {work.description && <span className="mt-2 block max-w-prose whitespace-pre-line">{work.description}</span>}
        {work.credit && <span className="mt-1 block text-xs text-mute-m">{work.credit}</span>}
      </figcaption>
    </figure>
  );
}
