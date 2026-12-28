// Textures dessinées sur canvas. La lumière est peinte dans les murs : aucun calcul d'éclairage en temps réel.
import * as THREE from "three";
import { DOOR_WIDTH, doorSpan, itemsOnWall, wallLength, type Doors } from "@/lib/museum/layout";
import { dimensions, type FloorId, type Room, type WallId, type Work } from "@/lib/museum/types";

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

/** Grain léger : évite les bandes visibles dans les dégradés. */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

export function wallTexture(room: Room, wall: WallId, works: Record<string, Work>, doors: Doors) {
  const W = wallLength(room, wall);
  const s = Math.min(56, 2048 / W);
  const [c, ctx] = canvas(W * s, room.height * s);
  const [w, h] = [c.width, c.height];
  const night = room.lighting === "soir";
  const items = itemsOnWall(room, wall, works);
  const door = doorSpan(room, wall, doors);
  ctx.fillStyle = room.wallColor;
  ctx.fillRect(0, 0, w, h);

  // Pénombre, puis on « découpe » la lumière des spots.
  const [d, dark] = canvas(w, h);
  dark.fillStyle = `rgba(8,9,14,${night ? 0.5 : 0.1})`;
  dark.fillRect(0, 0, w, h);
  dark.globalCompositeOperation = "destination-out";
  for (const it of items) {
    const spread = night ? 1 : 1.35;
    const rx = Math.max(it.w * 0.95, 0.95) * spread * s;
    const ry = Math.max(it.h * 0.95, 1.15) * spread * s;
    dark.save();
    dark.translate(it.x * s, h - (it.y + 0.15) * s);
    dark.scale(rx, ry);
    const g = dark.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    // Décroissance douce, sans bord visible.
    for (const [at, a] of [[0, 0.95], [0.3, 0.84], [0.5, 0.58], [0.7, 0.28], [0.85, 0.09], [1, 0]]) g.addColorStop(at, `rgba(0,0,0,${a})`);
    dark.fillStyle = g;
    dark.fillRect(-1, -1, 2, 2);
    dark.restore();
  }
  ctx.drawImage(d, 0, 0);

  if (night) {
    // Lumière chaude des spots.
    ctx.globalCompositeOperation = "lighter";
    for (const it of items) {
      ctx.save();
      ctx.translate(it.x * s, h - (it.y + 0.2) * s);
      ctx.scale(Math.max(it.w * 0.95, 0.95) * s, Math.max(it.h * 0.95, 1.15) * s);
      const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      g.addColorStop(0, "rgba(255,222,178,.2)");
      g.addColorStop(0.5, "rgba(255,222,178,.09)");
      g.addColorStop(1, "rgba(255,222,178,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // Occlusion : bas et haut du mur, angles de la pièce, bords du passage.
  const shade = (x0: number, y0: number, x1: number, y1: number, a: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(10,10,16,${a})`);
    g.addColorStop(0.35, `rgba(10,10,16,${a * 0.35})`);
    g.addColorStop(1, "rgba(10,10,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(x0, x1) || 0, Math.min(y0, y1) || 0, Math.abs(x1 - x0) || w, Math.abs(y1 - y0) || h);
  };
  shade(0, h, 0, h - 1.1 * s, 0.2);
  shade(0, 0, 0, 0.7 * s, night ? 0.3 : 0.1);
  shade(0, 0, 1.1 * s, 0, 0.2);
  shade(w, 0, w - 1.1 * s, 0, 0.2);

  // Ombre portée des œuvres.
  for (const it of items) {
    if (it.key === "panel") continue;
    const [x, y, iw, ih] = [(it.x - it.w / 2) * s, h - (it.y + it.h / 2) * s, it.w * s, it.h * s];
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.55)";
    ctx.shadowBlur = 0.11 * s;
    ctx.shadowOffsetY = 0.06 * s;
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.fillRect(x, y, iw, ih);
    ctx.restore();
  }
  // Plinthe
  ctx.fillStyle = "rgba(0,0,0,.16)";
  if (door) {
    ctx.fillRect(0, h - 0.1 * s, door[0] * s, 0.1 * s);
    ctx.fillRect((door[0] + DOOR_WIDTH) * s, h - 0.1 * s, w, 0.1 * s);
  } else ctx.fillRect(0, h - 0.1 * s, w, 0.1 * s);
  grain(ctx, w, h, 5);
  return toTexture(c);
}

const floors = new Map<string, HTMLCanvasElement>();
/** Motif de sol répétable. Retourne la texture et la taille d'un motif en mètres. */
export function floorTexture(floor: FloorId): [THREE.Texture, number] {
  const size = floor === "parquet" ? 2.4 : 3;
  let c = floors.get(floor);
  if (!c) {
    const [cv, ctx] = canvas(1024, 1024);
    c = cv;
    // Pseudo-aléatoire fixe : le sol est identique à chaque visite.
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    if (floor === "parquet") {
      const rows = 16;
      const rh = 1024 / rows;
      for (let r = 0; r < rows; r++) {
        const off = rnd() * 1024;
        for (let k = 0; k < 2; k++) {
          const l = 58 + rnd() * 9;
          for (const shift of [0, -1024]) {
            const x = ((off + k * 512) % 1024) + shift;
            ctx.fillStyle = `hsl(${31 + rnd() * 3} 34% ${l}%)`;
            ctx.fillRect(x, r * rh, 512, rh);
          }
        }
        for (let i = 0; i < 26; i++) {
          ctx.strokeStyle = `rgba(80,50,22,${0.03 + rnd() * 0.07})`;
          const y = r * rh + rnd() * rh;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(1024, y);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(50,28,12,.5)";
        ctx.fillRect(0, r * rh, 1024, 1.5);
        for (const k of [0, 512]) ctx.fillRect((off + k) % 1024, r * rh, 1.5, rh);
      }
    } else {
      ctx.fillStyle = floor === "beton" ? "#8f918f" : "#dcdbd6";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 260; i++) {
        const [x, y, r] = [rnd() * 1024, rnd() * 1024, 40 + rnd() * 160];
        const tone = rnd() > 0.5 ? 255 : 0;
        for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) {
          if (x + dx < -r || x + dx > 1024 + r || y + dy < -r || y + dy > 1024 + r) continue;
          const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          g.addColorStop(0, `rgba(${tone},${tone},${tone},.035)`);
          g.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
          ctx.fillStyle = g;
          ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
        }
      }
      if (floor === "marbre") {
        ctx.fillStyle = "rgba(60,60,58,.35)";
        for (const k of [0, 512]) { ctx.fillRect(k, 0, 1.5, 1024); ctx.fillRect(0, k, 1024, 1.5); }
      }
      grain(ctx, 1024, 1024, 8);
    }
    floors.set(floor, c);
  }
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return [t, size];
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
  ctx.fillStyle = room.lighting === "soir" || luminance(room.wallColor) < 0.55 ? "#f7f5ef" : "#17191c";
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
