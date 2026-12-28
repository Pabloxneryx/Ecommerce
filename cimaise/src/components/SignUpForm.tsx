"use client";

import Link from "next/link";
import { useState } from "react";
import { signUp } from "@/actions/account";
import { DISCIPLINES, slugify } from "@/lib/options";
import { Field, FieldError, Form, Status, Submit } from "./Form";

export function SignUpForm({ address, code }: { address: string; code: string }) {
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <Form action={signUp}>
      <Field label="Code d'invitation" name="code" required maxLength={40} defaultValue={code} autoCapitalize="none" autoComplete="off" spellCheck={false} hint="Il se trouve dans l'invitation envoyée par l'association." />
      <Field label="Nom d'artiste" name="name" required maxLength={80} autoComplete="name" onChange={(e) => { if (!touched) setSlug(slugify(e.target.value).replaceAll("-", "")); }} />
      <Field label="Adresse du site" name="slug" required maxLength={40} value={slug} autoCapitalize="none" spellCheck={false} hint={address.replace("*", slug || "votre-nom")} onChange={(e) => { setTouched(true); setSlug(e.target.value.toLowerCase()); }} />
      <Field as="select" label="Discipline principale" name="discipline" required defaultValue=""><option value="" disabled>Choisir</option>{DISCIPLINES.map((d) => <option key={d}>{d}</option>)}</Field>
      <Field label="E-mail" name="email" type="email" required autoComplete="email" />
      <Field label="Mot de passe" name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" hint="10 caractères au minimum." />
      <div><label className="check"><input type="checkbox" name="terms" required /> <span>J&apos;accepte les <Link href="/legal/conditions" target="_blank">conditions d&apos;utilisation</Link> et je présente mes propres œuvres.</span></label><FieldError name="terms" /></div>
      <Status />
      <Submit>Créer mon site</Submit>
    </Form>
  );
}
