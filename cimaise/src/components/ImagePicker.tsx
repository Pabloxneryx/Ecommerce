"use client";

import { useRef, useState } from "react";
import { FieldError } from "./Form";

type Img = { id: string; width: number; height: number };

async function toJpeg(bmp: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error())), "image/jpeg", quality));
}

// Le réencodage retire aussi les métadonnées de la photo, dont la position GPS.
async function upload(file: File): Promise<Img> {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error(`« ${file.name} » n'a pas pu être lue. Essayez en JPEG ou en PNG.`); });
  let large = await toJpeg(bmp, 2000, 0.88);
  if (large.size > 3_500_000) large = await toJpeg(bmp, 2000, 0.7);
  const f = new FormData();
  f.append("large", large, "l.jpg");
  f.append("medium", await toJpeg(bmp, 800, 0.82), "m.jpg");
  bmp.close();
  const r = await fetch("/api/images", { method: "POST", body: f }).catch(() => { throw new Error("Connexion interrompue. Réessayez."); });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? "L'envoi a échoué. Réessayez.");
  return data;
}

export function ImagePicker({ initial, max, label, hint }: { initial: Img[]; max: number; label: string; hint: string }) {
  const [images, setImages] = useState(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function add(files: FileList | null) {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith("image/") || /\.(hei[cf])$/i.test(f.name));
    const room = max === 1 ? 1 : max - images.length - busy;
    setError(list.length > room ? `${max} image${max > 1 ? "s" : ""} au maximum.` : "");
    // Empêche d'enregistrer le formulaire tant qu'un envoi est en cours.
    input.current?.setCustomValidity("Patientez : l'image est en cours d'envoi.");
    for (const file of list.slice(0, Math.max(0, room))) {
      setBusy((n) => n + 1);
      try {
        const img = await upload(file);
        setImages((prev) => (max === 1 ? [img] : [...prev, img]));
      } catch (e) {
        setError((e as Error).message);
      }
      setBusy((n) => n - 1);
    }
    if (input.current) {
      input.current.value = "";
      input.current.setCustomValidity("");
    }
  }

  return (
    <div className="field">
      <span className="label">{label}</span>
      <input type="hidden" name="images" value={images.map((i) => i.id).join(",")} />
      {images.length > 0 && (
        <ul className="thumbs">
          {images.map((img, i) => (
            <li key={img.id}>
              <img src={`/i/${img.id}/m`} width={img.width} height={img.height} alt={`Image ${i + 1}`} />
              <div>
                {max > 1 && i > 0 && <button type="button" className="link" onClick={() => setImages([img, ...images.filter((x) => x !== img)])}>Mettre en premier</button>}
                {max > 1 && i === 0 && images.length > 1 && <span>Principale</span>}
                <button type="button" className="link" onClick={() => setImages(images.filter((x) => x !== img))}>Retirer</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {(max === 1 || images.length < max) && (
        <label className={`drop ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
          <input ref={input} type="file" accept="image/*" multiple={max > 1} onChange={(e) => add(e.target.files)} />
          <strong>{busy ? "Envoi en cours…" : images.length && max === 1 ? "Changer l'image" : "Choisir ou déposer une image"}</strong>
          <span>{hint}</span>
        </label>
      )}
      <div aria-live="polite">{error && <small className="err">{error}</small>}</div>
      <FieldError name="images" />
    </div>
  );
}
