"use client";

import "@/app/site.css";
import { useState } from "react";
import { saveSite } from "@/actions/studio";
import type { Site } from "@/lib/data";
import { DISCIPLINES, type Pic, type Work } from "@/lib/options";
import { Field, Form, Status, Submit } from "./Form";
import { ImagePicker } from "./ImagePicker";
import { LookPicker } from "./LookPicker";
import { SiteFrame, SiteHome } from "./SiteView";

export function SiteEditor({ site, works, portrait, address }: { site: Site; works: Work[]; portrait: (Pic & { id: string }) | null; address: string }) {
  const [s, setS] = useState(site);
  const bind = (k: "name" | "tagline" | "city" | "discipline" | "slug") => ({ name: k, value: s[k], onChange: (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value }) });
  return (
    <Form action={saveSite} className="editor">
      <div className="col">
        <LookPicker works={works} look={s} onChange={(look) => setS({ ...s, ...look })} />
        <Field label="Nom d'artiste" required maxLength={80} {...bind("name")} />
        <Field label="Phrase d'accueil" maxLength={160} hint="Une phrase en haut de votre site." {...bind("tagline")} />
        <div className="line">
          <Field as="select" label="Discipline" {...bind("discipline")}>{DISCIPLINES.map((d) => <option key={d}>{d}</option>)}</Field>
          <Field label="Ville" maxLength={80} {...bind("city")} />
        </div>
        <Field label="Adresse du site" required maxLength={40} autoCapitalize="none" spellCheck={false} hint={<>{address.replace("*", s.slug || "votre-nom")}{s.slug !== site.slug && ". L'ancienne adresse ne fonctionnera plus."}</>} {...bind("slug")} />
        <Field as="textarea" label="Biographie" name="bio" rows={6} maxLength={5000} defaultValue={site.bio} />
        <Field as="textarea" label="Démarche" name="statement" rows={6} maxLength={5000} defaultValue={site.statement} />
        <ImagePicker label="Portrait ou vue d'atelier" max={1} initial={portrait ? [{ id: portrait.id, width: portrait.width, height: portrait.height }] : []} hint="Affiché sur la page À propos." />
        <div className="line">
          <Field label="Autre site" name="website" maxLength={300} defaultValue={site.website} placeholder="exemple.fr" />
          <Field label="Instagram" name="instagram" maxLength={80} defaultValue={site.instagram} placeholder="@votrenom" />
        </div>
        <Field label="Vidéo de présentation (facultatif)" name="video_url" maxLength={300} defaultValue={site.video_url} placeholder="Lien YouTube ou Vimeo" hint="Visite d'atelier, entretien. Affichée sur la page À propos." />
        <details className="tune" open={site.english || undefined}>
          <summary>Version anglaise</summary>
          <div className="col">
            <label className="check"><input type="checkbox" name="english" defaultChecked={site.english} /> <span>Proposer mon site en anglais. Les menus sont traduits ; un texte laissé vide s&apos;affiche en français.</span></label>
            <Field label="Phrase d'accueil en anglais" name="tagline_en" maxLength={160} defaultValue={site.tagline_en} />
            <Field as="textarea" label="Biographie en anglais" name="bio_en" rows={5} maxLength={5000} defaultValue={site.bio_en} />
            <Field as="textarea" label="Démarche en anglais" name="statement_en" rows={5} maxLength={5000} defaultValue={site.statement_en} />
          </div>
        </details>
        <div className="save"><Status /><Submit>Enregistrer</Submit></div>
      </div>
      <div className="editor-view">
        <p className="label">Aperçu</p>
        <div className="preview" inert><SiteFrame preview site={s} base=""><SiteHome preview site={s} works={works} base="" /></SiteFrame></div>
      </div>
    </Form>
  );
}
