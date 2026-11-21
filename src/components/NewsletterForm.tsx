"use client";

import { useState } from "react";
import { site } from "@/lib/site";

export function NewsletterForm({ dark, source, onDone }: { dark?: boolean; source: string; onDone?: () => void }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      if (!res.ok) throw new Error();
      setState("done");
      try {
        localStorage.setItem("nocea-subscribed", "1");
      } catch {}
      onDone?.();
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className={`rounded-xl px-4 py-3 text-sm ${dark ? "bg-white/10" : "bg-white"}`}>
        Merci ! Votre code : <strong className="tracking-wider">{site.welcomeCode}</strong> (−{site.welcomePercent} %), à saisir au paiement.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <label htmlFor={`nl-${source}`} className="sr-only">Adresse e-mail</label>
      <input
        id={`nl-${source}`}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="votre@email.fr"
        className={dark ? "w-full rounded-full border border-white/20 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-white/60" : "input rounded-full"}
      />
      <button disabled={state === "loading"} className={dark ? "btn bg-gold text-night hover:bg-[#d8b57c]" : "btn-primary"}>
        {state === "loading" ? "…" : "OK"}
      </button>
      {state === "error" && <span className="sr-only" role="alert">Erreur, réessayez.</span>}
    </form>
  );
}
