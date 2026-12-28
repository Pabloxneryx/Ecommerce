"use client";

import { startTransition, useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/musee/actions";

export function Submit({ children, className = "m-btn", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return <button {...rest} className={className} disabled={pending || rest.disabled}>{pending ? "Un instant…" : children}</button>;
}

/** Formulaire avec message d'erreur. Les champs gardent leur saisie si l'enregistrement est refusé. */
export function ActionForm({ action, submit, children, className }: { action: (s: FormState, f: FormData) => Promise<FormState>; submit: string; children: React.ReactNode; className?: string }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form className={className} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}>
      {children}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button className="m-btn" disabled={pending}>{pending ? "Enregistrement…" : submit}</button>
        <p role="status" className={`text-sm ${state.error ? "font-semibold text-red-700" : "text-mute-m"}`}>{pending ? "" : state.error ?? (state.saved ? "Modifications enregistrées." : "")}</p>
      </div>
    </form>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-mute-m">{hint}</span>}
    </label>
  );
}

/** Bouton de suppression, avec confirmation. */
export function DeleteForm({ action, fields, label, message }: { action: (f: FormData) => Promise<void>; fields: Record<string, string>; label: string; message: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Submit className="cursor-pointer text-sm font-semibold text-red-700 underline underline-offset-4 hover:text-red-900">{label}</Submit>
    </form>
  );
}
