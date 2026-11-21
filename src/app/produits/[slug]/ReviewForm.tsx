"use client";

import { useState } from "react";

export function ReviewForm({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("loading");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, rating, author: f.get("author"), email: f.get("email"), title: f.get("title"), body: f.get("body"), website: f.get("website") }),
    }).catch(() => null);
    setState(res?.ok ? "done" : "error");
  }

  if (state === "done") return <p className="mt-6 rounded-2xl bg-white p-5 text-sm">Merci ! Votre avis sera publié après vérification.</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn-ghost mt-6">Écrire un avis</button>;

  return (
    <form onSubmit={submit} className="mt-6 space-y-3 rounded-2xl bg-white p-5">
      <fieldset className="flex items-center gap-1">
        <legend className="mb-1 text-sm font-medium">Votre note</legend>
        {[1, 2, 3, 4, 5].map((i) => (
          <button type="button" key={i} onClick={() => setRating(i)} className={`text-2xl ${i <= rating ? "text-gold" : "text-line"}`} aria-label={`${i} étoile${i > 1 ? "s" : ""}`} aria-pressed={i === rating}>★</button>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="author" required maxLength={60} placeholder="Prénom et initiale (ex. Claire M.)" className="input" />
        <input name="email" type="email" required placeholder="E-mail (non publié)" className="input" />
      </div>
      <input name="title" required maxLength={100} placeholder="Titre de votre avis" className="input" />
      <textarea name="body" required minLength={20} maxLength={2000} rows={4} placeholder="Votre expérience (20 caractères minimum)" className="input" />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <p className="text-xs text-muted">Les avis sont vérifiés avant publication. Nous publions les avis positifs comme négatifs.</p>
      <button disabled={state === "loading"} className="btn-primary">{state === "loading" ? "Envoi…" : "Envoyer mon avis"}</button>
      {state === "error" && <p className="text-sm text-red-700" role="alert">Une erreur est survenue, réessayez.</p>}
    </form>
  );
}
