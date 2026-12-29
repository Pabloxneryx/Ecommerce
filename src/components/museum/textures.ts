// Textures dessinées sur canevas : textes muraux, cartels et ombres des cadres.
import * as THREE from "three";
import { wallTone } from "@/lib/museum/environments";
import { dimensions, type Room, type Work } from "@/lib/museum/types";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Ombre douce d'un cadre sur le mur, plus marquée vers le bas. */
export function shadowTexture(w: number, h: number, margin: number, night: boolean) {
  const s = Math.min(160, 512 / Math.max(w + 2 * margin, h + 2 * margin));
  const [c, ctx] = canvas((w + 2 * margin) * s, (h + 2 * margin) * s);
  const far = 4000;
  // Seule l'ombre est dessinée : la forme elle-même reste hors du canevas.
  for (const [blur, drop, alpha] of [[0.022, 0.008, 0.45], [0.06, 0.03, 0.28], [0.085, 0.06, night ? 0.3 : 0.18]]) {
    ctx.save();
    ctx.shadowColor = `rgba(0,0,0,${alpha})`;
    ctx.shadowBlur = blur * s * 2;
    ctx.shadowOffsetX = far;
    ctx.shadowOffsetY = drop * s;
    ctx.fillRect(margin * s - far, margin * s, w * s, h * s);
    ctx.restore();
  }
  return toTexture(c);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, lines: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  if (out.length > lines) { out.length = lines; out[lines - 1] = `${out[lines - 1].replace(/[\s,.;:]+$/, "")}…`; }
  return out;
}

const luminance = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l;

/** Texte mural en lettrage direct : fond transparent, encre claire ou sombre selon le mur. */
export function panelTexture(room: Room, font: string) {
  const [c, ctx] = canvas(1024, 1024);
  ctx.fillStyle = (room.lighting === "soir" && luminance(wallTone(room, room.panelWall)) < 0.8) || luminance(wallTone(room, room.panelWall)) < 0.6 ? "#f7f5ef" : "#17191c";
  ctx.textBaseline = "top";
  let size = 118;
  let title: string[] = [];
  for (; size > 56; size -= 6) {
    ctx.font = `600 ${size}px ${font}`;
    title = wrap(ctx, room.name, 1000, 9);
    if (title.length <= 2 && title.every((l) => ctx.measureText(l).width <= 1000)) break;
  }
  let y = 10;
  for (const l of title.slice(0, 3)) { ctx.fillText(l, 0, y, 1010); y += size * 1.02; }
  y += 44;
  let body = 50;
  let lines: string[] = [];
  for (; body >= 30; body -= 2) {
    ctx.font = `400 ${body}px ${font}`;
    lines = wrap(ctx, room.text, 940, 99);
    if (y + lines.length * body * 1.36 < 1010) break;
  }
  lines = wrap(ctx, room.text, 940, Math.max(1, Math.floor((1010 - y) / (body * 1.36))));
  for (const l of lines) { ctx.fillText(l, 0, y); y += body * 1.36; }
  return toTexture(c);
}

export function labelTexture(work: Work, font: string) {
  const [c, ctx] = canvas(512, 288);
  ctx.fillStyle = "#fbfaf7";
  ctx.fillRect(0, 0, 512, 288);
  ctx.fillStyle = "#1a1c1f";
  ctx.textBaseline = "top";
  let y = 26;
  if (work.artistName) { ctx.font = `400 30px ${font}`; ctx.fillText(work.artistName, 28, y, 456); y += 42; }
  ctx.font = `600 36px ${font}`;
  for (const l of wrap(ctx, work.title, 456, 2)) { ctx.fillText(l, 28, y, 456); y += 43; }
  ctx.fillStyle = "#5c6065";
  ctx.font = `400 25px ${font}`;
  y += 8;
  for (const l of [work.year, ...wrap(ctx, work.technique, 456, 1), dimensions(work)].filter(Boolean)) { ctx.fillText(l, 28, y, 456); y += 32; }
  return toTexture(c);
}
