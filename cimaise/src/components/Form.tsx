"use client";

import { createContext, startTransition, useActionState, useContext, type ComponentProps, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/form";

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

type Props = { action: (s: FormState, f: FormData) => Promise<FormState>; children: ReactNode; className?: string; hideOnSuccess?: boolean; clearOnSuccess?: boolean };

/** Formulaire relié à une action serveur. La saisie est conservée en cas d'erreur. */
export function Form({ action, children, className = "", hideOnSuccess, clearOnSuccess }: Props) {
  const [state, dispatch, pending] = useActionState(async (prev: FormState, f: FormData) => action(prev, f), {});
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Sans preventDefault, React viderait les champs après chaque envoi.
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (!clearOnSuccess) return startTransition(() => dispatch(data));
    form.dataset.sent = "1";
    startTransition(() => dispatch(data));
  }
  if (state.ok && hideOnSuccess) return <p className="notice ok" role="status">{state.ok}</p>;
  return (
    <form action={dispatch} onSubmit={onSubmit} className={`form ${className}`}
      ref={(el) => { if (el && state.ok && clearOnSuccess && el.dataset.sent) { delete el.dataset.sent; el.reset(); } }}>
      <Ctx value={{ state, pending }}>{children}</Ctx>
    </form>
  );
}

export function Status() {
  const { state } = useContext(Ctx);
  return <div aria-live="polite">{state.error ? <p className="notice bad">{state.error}</p> : state.ok ? <p className="notice ok">{state.ok}</p> : null}</div>;
}

export function Submit({ children, className = "btn", wait = "Un instant…" }: { children: ReactNode; className?: string; wait?: string }) {
  const { pending } = useContext(Ctx);
  return <button className={className} disabled={pending}>{pending ? wait : children}</button>;
}

type FieldProps = { label: string; name: string; hint?: ReactNode } & (
  | ({ as?: "input" } & ComponentProps<"input">)
  | ({ as: "textarea" } & ComponentProps<"textarea">)
  | ({ as: "select" } & ComponentProps<"select">)
);

export function Field({ label, hint, as = "input", className = "", ...props }: FieldProps) {
  const error = useContext(Ctx).state.fields?.[props.name];
  const id = `f-${props.name}`;
  const Tag = as as "input";
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-aide` : undefined} {...(props as ComponentProps<"input">)} />
      {(error || hint) && <small id={`${id}-aide`} className={error ? "err" : ""}>{error ?? hint}</small>}
    </div>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = useContext(Ctx).state.fields?.[name];
  return error ? <small className="err">{error}</small> : null;
}
