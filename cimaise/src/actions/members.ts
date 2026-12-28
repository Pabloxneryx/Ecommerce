"use server";

import crypto from "node:crypto";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { reader, type FormState } from "@/lib/form";

function validDate(v: string) {
  const d = new Date(`${v}T12:00:00Z`);
  return /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(+d) && d.toISOString().startsWith(v);
}

/** Une ligne par adhérent, « Nom ; e-mail ». Une adresse déjà connue voit sa cotisation mise à jour. */
export async function saveMembers(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const r = reader(f);
  const until = r.raw("paid_until");
  if (!validDate(until)) r.errors.paid_until = "Indiquez une date valide.";
  const lines = r.raw("list").split("\n").map((l) => l.trim()).filter(Boolean);
  const people = new Map<string, string>();
  const bad: string[] = [];
  for (const line of lines) {
    const parts = line.split(/[;,\t]/).map((s) => s.trim()).filter(Boolean);
    const email = parts.find((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    const name = parts.filter((s) => s !== email).join(" ").slice(0, 120);
    if (email && email.length <= 254 && name) people.set(email.toLowerCase(), name);
    else bad.push(line.slice(0, 60));
  }
  if (!lines.length) r.errors.list = "Ajoutez au moins un adhérent.";
  else if (lines.length > 1000) r.errors.list = "1000 lignes au maximum par envoi.";
  else if (bad.length) r.errors.list = `Il manque un nom ou un e-mail : « ${bad.slice(0, 3).join(" », « ")} »${bad.length > 3 ? ` et ${bad.length - 3} autres` : ""}. Rien n'a été enregistré.`;
  const failed = r.fail();
  if (failed) return failed;

  const rows = await q<{ added: boolean }>(
    `insert into members (email, name, code, paid_until)
     select e, n, c, $4::date from unnest($1::text[], $2::text[], $3::text[]) as t(e, n, c)
     on conflict (email) do update set name = excluded.name, paid_until = excluded.paid_until returning xmax = 0 as added`,
    [[...people.keys()], [...people.values()], [...people].map(() => crypto.randomBytes(12).toString("base64url")), until]);
  const added = rows.filter((x) => x.added).length;
  refresh();
  return { ok: `Adhérents ajoutés : ${added}. Cotisations mises à jour : ${rows.length - added}.` };
}

export async function setPaidUntil(f: FormData) {
  await requireAdmin();
  const until = String(f.get("paid_until"));
  if (validDate(until)) await q("update members set paid_until = $2 where id = $1", [Number(f.get("id")) || 0, until]);
  refresh();
}

/** Réservé aux adhérents sans compte : les autres perdraient le lien avec leur site. */
export async function deleteMember(f: FormData) {
  await requireAdmin();
  await q("delete from members where id = $1 and user_id is null", [Number(f.get("id")) || 0]);
  refresh();
}
