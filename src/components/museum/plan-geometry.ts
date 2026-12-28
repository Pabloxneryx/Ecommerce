import type { Room } from "@/lib/museum/types";

/** Épaisseur des murs entre deux salles, en mètres. */
export const GAP = 0.5;

export type RoomSpan = { zS: number; zN: number; w: number };
/** Les salles se suivent en enfilade vers les z négatifs. */
export function spans(rooms: Room[]): RoomSpan[] {
  const out: RoomSpan[] = [];
  let z = 0;
  for (const r of rooms) {
    out.push({ zS: z, zN: z - r.depth, w: r.width });
    z -= r.depth + GAP;
  }
  return out;
}
