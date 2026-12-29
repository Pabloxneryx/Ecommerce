import { frameColors, type FrameId } from "@/lib/museum/types";

const light: Partial<Record<FrameId, string>> = { or: "#e6c983", baroque: "#e9cc86", argent: "#dedcd7", bois: "#ab8358", noyer: "#6a4836" };

/** Cadre vu de face, dessiné autour d'une image placée en (x, y). f : largeur du cadre. */
export function FrameShape({ x, y, w, h, f, frame }: { x: number; y: number; w: number; h: number; f: number; frame: FrameId }) {
  const ring = (k: number) => ({ x: x - f * k, y: y - f * k, width: w + 2 * f * k, height: h + 2 * f * k });
  return (
    <>
      <rect {...ring(1)} fill={frameColors[frame]} />
      {frame === "passe" && <rect {...ring(0.82)} fill="#f4f1e8" />}
      {frame === "caisse" && <rect {...ring(0.76)} fill="none" stroke="#4a4a4c" strokeWidth={f * 0.42} />}
      {light[frame] && <rect {...ring(0.72)} fill="none" stroke={light[frame]} strokeWidth={f * 0.2} />}
      {frame === "baroque" && <rect {...ring(0.25)} fill="none" stroke={light.baroque} strokeWidth={f * 0.12} />}
    </>
  );
}
