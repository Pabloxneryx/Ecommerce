import { imageUrl, type Room, type Work } from "@/lib/museum/types";

export const statuesOf = (rooms: Room[], works: Record<string, Work>) => rooms.flatMap((r) => r.sculptures.flatMap((s) => works[s.workId] ?? []));

/** Bandeau d'une exposition ou d'une salle de sculptures : leurs portraits côte à côte, sur le fond uni qu'ils partagent. */
export function StatueBand({ works, className }: { works: Work[]; className: string }) {
  return (
    <span className={`flex justify-center overflow-hidden bg-[#e0e0dc] ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {works.slice(0, 4).map((w) => <img key={w.id} src={imageUrl(w.image)} alt="" className="h-full w-auto min-w-0 object-contain" />)}
    </span>
  );
}
