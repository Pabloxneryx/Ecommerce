"use client";

import { encode, type SculptureMesh } from "../sculpture/format";

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("ce format n'est pas lisible par le navigateur (utilisez JPEG, PNG ou WebP)");
  }
}

async function resize(bmp: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; // les zones transparentes deviennent blanches
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  // JPEG : le seul format que tous les navigateurs savent produire (Safari n'exporte pas en WebP).
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("conversion impossible"))), "image/jpeg", quality));
}

/** Réduit l'image dans le navigateur (grande et petite versions), puis l'envoie. */
export async function uploadImage(file: File): Promise<{ id: string; ratio: number }> {
  const bmp = await decode(file);
  const ratio = bmp.width / bmp.height;
  const small = await resize(bmp, 800, 0.8);
  let full = await resize(bmp, 2400, 0.86);
  if (full.size + small.size > 3_800_000) full = await resize(bmp, 1800, 0.76);
  bmp.close();
  const form = new FormData();
  form.set("full", new File([full], "full.jpg", { type: "image/jpeg" }));
  form.set("small", new File([small], "small.jpg", { type: "image/jpeg" }));
  const res = await fetch("/admin/musee/images", { method: "POST", body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `envoi refusé (${res.status})`);
  return { id: body.id, ratio };
}

/** Envoie une sculpture au format compact. */
export async function uploadModel(mesh: SculptureMesh): Promise<string> {
  let body = await encode(mesh);
  if (body.size > 4_000_000) body = await encode({ ...mesh, map: null, uv: null });
  if (body.size > 4_000_000) throw new Error("ce modèle reste trop lourd après compression");
  const res = await fetch("/admin/musee/modeles", { method: "POST", body, headers: { "Content-Type": "application/octet-stream" } });
  const reply = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(reply.error ?? `envoi refusé (${res.status})`);
  return reply.id;
}
