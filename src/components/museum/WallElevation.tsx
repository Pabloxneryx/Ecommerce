import { DOOR_HEIGHT, DOOR_WIDTH, PANEL, doorSpan, doorsOf, frameWidth, wallLength } from "@/lib/museum/layout";
import { FrameShape } from "./FrameShape";
import { wallTone } from "@/lib/museum/environments";
import { WALLS, floorTones, imageUrl, type Exhibition, type WallId } from "@/lib/museum/types";

/** Le mur le plus représentatif d'une exposition : celui qui porte la plus grande longueur d'œuvres. */
export function bestWall(expo: Exhibition): { room: number; wall: WallId } | null {
  let best: { room: number; wall: WallId } | null = null;
  let score = 0;
  expo.rooms.forEach((room, i) => {
    for (const wall of WALLS) {
      const hung = room.placements.filter((p) => p.wall === wall && expo.works[p.workId]);
      const s = hung.reduce((t, p) => t + expo.works[p.workId].widthCm / 100, 0) / wallLength(room, wall) + hung.length * 0.12;
      if (hung.length && s > score) { score = s; best = { room: i, wall }; }
    }
  });
  return best;
}

/** Élévation d'un mur à l'échelle : les œuvres sont à leur taille réelle par rapport au visiteur. */
export function WallElevation({ expo, room: index, wall, className }: { expo: Exhibition; room: number; wall: WallId; className?: string }) {
  const room = expo.rooms[index];
  const len = wallLength(room, wall);
  const H = room.height;
  const floor = 0.35;
  const door = doorSpan(room, wall, doorsOf(index, expo.rooms.length));
  const hung = room.placements.filter((p) => p.wall === wall && expo.works[p.workId]).sort((a, b) => a.x - b.x);
  // Le visiteur se place dans le plus grand espace libre.
  const edges = [0, ...hung.flatMap((p) => [p.x - expo.works[p.workId].widthCm / 200, p.x + expo.works[p.workId].widthCm / 200]), len];
  let person = 0.6;
  let free = 0;
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > free) { free = edges[i + 1] - edges[i]; person = (edges[i] + edges[i + 1]) / 2; }
  const id = `${room.id}-${wall}`.replace(/[^\w-]/g, "");
  return (
    <svg viewBox={`0 0 ${len} ${H + floor}`} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`h-${id}`}><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`v-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0a10" stopOpacity=".22" /><stop offset=".5" stopColor="#0a0a10" stopOpacity="0" /><stop offset="1" stopColor="#0a0a10" stopOpacity=".16" /></linearGradient>
      </defs>
      <rect x={-len} width={len * 3} y={-H} height={H * 2} fill={wallTone(room, wall)} />
      {hung.map((p) => { const w = expo.works[p.workId]; return <ellipse key={p.workId} cx={p.x} cy={H - p.y - 0.1} rx={Math.max(0.8, w.widthCm / 90)} ry={Math.max(0.9, w.heightCm / 85)} fill={`url(#h-${id})`} />; })}
      <rect x={-len} width={len * 3} y={0} height={H} fill={`url(#v-${id})`} />
      {door && <rect x={door[0]} y={H - DOOR_HEIGHT} width={DOOR_WIDTH} height={DOOR_HEIGHT} fill="#0a0a10" opacity=".55" />}
      {room.panelWall === wall && [0, 0.2, 0.32, 0.44, 0.56].map((dy, i) => <rect key={dy} x={room.panelX - PANEL.width / 2} y={H - PANEL.y - 0.5 + dy} width={[0.9, 1.4, 1.3, 1.4, 0.8][i]} height={i ? 0.035 : 0.09} fill="#fff" opacity=".45" />)}
      {hung.map((p) => {
        const w = expo.works[p.workId];
        const [ww, wh] = [w.widthCm / 100, w.heightCm / 100];
        const f = frameWidth(w, p.frame);
        const [x, y] = [p.x - ww / 2, H - p.y - wh / 2];
        return (
          <g key={p.workId}>
            <rect x={x - f + 0.03} y={y - f + 0.06} width={ww + 2 * f} height={wh + 2 * f} fill="#000" opacity=".16" />
            <FrameShape x={x} y={y} w={ww} h={wh} f={f} frame={p.frame} />
            <image href={imageUrl(w.image, "small")} x={x} y={y} width={ww} height={wh} preserveAspectRatio="xMidYMid slice" />
          </g>
        );
      })}
      <rect x={-len} width={len * 3} y={H} height={floor + 1} fill={floorTones[room.floor]} />
      <g transform={`translate(${person} ${H + 0.12}) scale(.8 1)`} fill="#121316" opacity=".88">
        <circle cy="-1.6" r=".11" />
        <path d="M-.07-1.46h.14q.16.03.17.2l.03.52q0 .06-.05.06t-.06-.06l-.05-.42-.02.5.03.64q0 .05-.06.05h-.05l-.05-.6-.05.6h-.05q-.06 0-.06-.05l.03-.64-.02-.5-.05.42q-.01.06-.06.06t-.05-.06l.03-.52q.01-.17.17-.2z" />
      </g>
    </svg>
  );
}
