"use client";

import { useEffect, useRef, useState } from "react";
import { saveWork, type FormState } from "@/app/admin/musee/actions";
import { finishNames, finishTones, modelUrl, type Artist, type FinishId, type Work } from "@/lib/museum/types";
import type { SculptureMesh } from "../sculpture/format";
import type { SculptureViewer } from "../sculpture/viewer";
import { ActionForm, Field } from "./forms";
import { uploadImage, uploadModel } from "./upload";
import { Identity, Texts, read, show } from "./WorkForm";

const SAMPLE = "demo:buste";

export function SculptureForm({ work, artists }: { work?: Work; artists: Artist[] }) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<SculptureViewer | null>(null);
  const framed = useRef(false);
  const [mesh, setMesh] = useState<SculptureMesh | null>(null);
  /** Adresse du modèle s'il est déjà enregistré tel quel. */
  const [model, setModel] = useState(work?.model ?? "");
  const [colored, setColored] = useState(true);
  const [finish, setFinish] = useState<FinishId>(work?.finish ?? "origine");
  const [h, setH] = useState(work ? show(work.heightCm) : "50");
  const [info, setInfo] = useState("");
  const [step, setStep] = useState(work ? "Chargement" : "");
  const [error, setError] = useState("");

  const size = mesh ? extent(mesh) : [0, 0];
  const height = read(h) > 0 ? read(h) : 50;

  const open = async (address: string) => {
    setError("");
    setStep("Chargement");
    try {
      const { loadSculpture } = await import("../sculpture/format");
      const m = await loadSculpture(modelUrl(address));
      framed.current = false;
      setMesh(m);
      setModel(address);
      setColored(Boolean(m.map || m.color));
    } catch (e) { setError((e as Error).message); }
    setStep("");
  };
  // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture du modèle déjà enregistré, une seule fois
  useEffect(() => { if (work?.model) void open(work.model); }, [work]);

  const pick = async (list: FileList | null) => {
    // Copie immédiate : la liste se vide dès que le champ est remis à zéro.
    const files = [...(list ?? [])];
    if (!files.length) return;
    setError("");
    setInfo("");
    setStep("Lecture du fichier");
    try {
      const { importSculpture } = await import("../sculpture/import");
      const r = await importSculpture(files, setStep);
      framed.current = false;
      setMesh(r.mesh);
      setModel("");
      setColored(r.colored);
      setFinish(r.colored ? "origine" : finish === "origine" ? "marbre" : finish);
      const kept = r.mesh.index.length / 3;
      setInfo(kept < r.triangles * 0.95 ? `${r.triangles.toLocaleString("fr-FR")} triangles, allégés à ${Math.round(kept).toLocaleString("fr-FR")} pour une visite fluide.` : `${Math.round(kept).toLocaleString("fr-FR")} triangles.`);
    } catch (e) {
      setError(`Sculpture non lue : ${(e as Error).message}.`);
    }
    setStep("");
  };

  useEffect(() => {
    let live = true;
    if (!mesh) return;
    (async () => {
      try {
        if (!viewer.current) {
          const { SculptureViewer } = await import("../sculpture/viewer");
          if (!live) return;
          viewer.current ??= new SculptureViewer(host.current!, "#dfe0dc");
        }
        await viewer.current.show(mesh, finish, height / 100, framed.current);
        framed.current = true;
      } catch (e) {
        console.error(e);
        if (live) setError("Votre navigateur n'affiche pas la 3D : la sculpture ne peut pas être préparée ici.");
      }
    })();
    return () => { live = false; };
  }, [mesh, finish, height]);
  useEffect(() => () => { viewer.current?.dispose(); viewer.current = null; }, []);

  const rotate = async (axis: "x" | "y" | "z") => {
    if (!mesh) return;
    const { quarterTurn } = await import("../sculpture/format");
    framed.current = false;
    setMesh(quarterTurn(mesh, axis));
    setModel("");
  };

  /** Le modèle et son image de couverture partent avec la fiche. */
  const save = async (state: FormState, form: FormData): Promise<FormState> => {
    if (!mesh) return { error: "Ajoutez le fichier 3D de la sculpture." };
    try {
      const unchanged = work && model === work.model && finish === work.finish && Math.abs(height - work.heightCm) < 0.05;
      form.set("model", model || await uploadModel(mesh));
      form.set("image", unchanged ? work.image : (await uploadImage(await viewer.current!.poster())).id);
      setModel(String(form.get("model")));
    } catch (e) {
      return { error: `Envoi impossible : ${(e as Error).message}.` };
    }
    return saveWork(state, form);
  };

  return (
    <ActionForm action={save} submit={work ? "Enregistrer" : "Ajouter la sculpture"} className="grid max-w-6xl gap-x-12 gap-y-8 lg:grid-cols-[1.15fr_1fr] [&>div:last-child]:lg:col-start-2 [&>div:last-child]:mt-0">
      <div>
        {work && <input type="hidden" name="id" value={work.id} />}
        <input type="hidden" name="kind" value="sculpture" />
        <input type="hidden" name="finish" value={finish} />
        <input type="hidden" name="widthCm" value={size[0] * height} />
        <input type="hidden" name="depthCm" value={size[1] * height} />
        <div className="relative bg-[#dfe0dc]" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!step) void pick(e.dataTransfer.files); }}>
          <div ref={host} role="img" aria-label="Sculpture en 3D" className="aspect-[5/6] max-h-[38rem] w-full overflow-hidden" />
          {!mesh && !step && (
            <div className="absolute inset-0 grid place-content-center gap-4 p-6 text-center">
              <p className="text-lg font-semibold">Déposez votre fichier .obj ici</p>
              <p className="mx-auto max-w-xs text-sm leading-relaxed text-mute-m">Si la sculpture a des couleurs, ajoutez en même temps le fichier .mtl et ses images, ou une archive .zip qui contient le tout.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <FileButton onPick={pick} className="m-btn">Choisir un fichier</FileButton>
                <button type="button" className="m-btn-line" onClick={() => { setFinish("marbre"); void open(SAMPLE); }}>Essayer avec un exemple</button>
              </div>
            </div>
          )}
          {step && <p role="status" className="absolute inset-x-0 bottom-0 bg-ink-m/85 px-4 py-2.5 text-center text-sm font-semibold text-white">{step}…</p>}
        </div>
        {mesh && (
          <div className="mt-3 flex flex-wrap items-center gap-px">
            <button type="button" className="m-chip" onClick={() => rotate("x")}>Basculer</button>
            <button type="button" className="m-chip" onClick={() => rotate("z")}>Coucher</button>
            <button type="button" className="m-chip" onClick={() => rotate("y")}>Tourner la face</button>
            <FileButton onPick={pick} className="m-chip ml-auto">Remplacer le fichier</FileButton>
          </div>
        )}
        <p className="mt-2 text-xs leading-relaxed text-mute-m">{mesh ? <>Faites glisser pour tourner autour. Si la sculpture est couchée ou de dos, redressez-la avec ces boutons : c&apos;est sa face avant qui regardera les visiteurs. {info}</> : "Formats acceptés : .obj, seul ou avec ses couleurs. Un modèle très détaillé est allégé automatiquement."}</p>
        {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
      </div>
      <div className="space-y-5">
        <Identity work={work} artists={artists} technique="Marbre" />
        <Field label="Hauteur réelle (cm)" hint={mesh ? `Largeur ${show(size[0] * height)} cm, profondeur ${show(size[1] * height)} cm, d'après les proportions du modèle.` : "La largeur et la profondeur suivent les proportions du modèle."}>
          <input name="heightCm" inputMode="decimal" required value={h} className="m-input max-w-40 tabular-nums" onChange={(e) => setH(e.target.value)} />
        </Field>
        <fieldset>
          <legend className="text-sm font-semibold">Matière</legend>
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
            {(Object.keys(finishNames) as FinishId[]).map((f) => (
              <button key={f} type="button" aria-pressed={finish === f} onClick={() => setFinish(f)} className={`flex cursor-pointer items-center gap-2 bg-white px-2.5 py-2 text-left text-xs leading-snug hover:text-signal ${finish === f ? "outline-2 outline-signal" : ""}`}>
                <span className="size-5 shrink-0 rounded-full border border-black/15" style={{ background: finishTones[f] }} />{finishNames[f]}
              </button>
            ))}
          </div>
          {mesh && finish === "origine" && !colored && <p className="mt-2 text-xs text-mute-m">Ce fichier ne contient pas de couleurs : la sculpture prend une teinte neutre.</p>}
        </fieldset>
        <Texts work={work} />
      </div>
    </ActionForm>
  );
}

function FileButton({ onPick, className, children }: { onPick: (f: FileList | null) => void; className: string; children: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()}>{children}</button>
      {/* Pas de filtre de type : iOS grise les fichiers .obj qu'il ne connaît pas. */}
      <input ref={input} type="file" multiple hidden onChange={(e) => { onPick(e.target.files); e.target.value = ""; }} />
    </>
  );
}

/** Largeur et profondeur pour une hauteur de 1. */
function extent({ position: p }: SculptureMesh) {
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
  return [x1 - x0, z1 - z0];
}
