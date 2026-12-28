"use server";

import { redirect } from "next/navigation";
import { allow, clientKey, createSession, endSession, hashPassword, newToken, requireUser, sha256, verifyPassword } from "@/lib/auth";
import { config } from "@/lib/config";
import { q, tx, uniqueViolation } from "@/lib/db";
import { reader, type FormState } from "@/lib/form";
import { sendMail } from "@/lib/mail";
import { DISCIPLINES, slugError } from "@/lib/options";

const SLOW_DOWN = { error: "Trop de tentatives. Réessayez dans quelques minutes." };
const password = (r: ReturnType<typeof reader>, f: FormData, k = "password") => {
  const p = String(f.get(k) ?? "");
  if (p.length < 10 || p.length > 200) r.errors[k] = "10 caractères au minimum.";
  return p;
};

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  const r = reader(f);
  const name = r.text("name", 80, "Indiquez votre nom d'artiste.");
  const slug = r.raw("slug").toLowerCase();
  const discipline = r.raw("discipline");
  const email = r.email();
  const code = r.raw("code");
  const pwd = password(r, f);
  const bad = slugError(slug);
  if (bad) r.errors.slug = bad;
  if (!DISCIPLINES.includes(discipline)) r.errors.discipline = "Choisissez une discipline.";
  if (f.get("terms") !== "on") r.errors.terms = "Acceptez les conditions pour continuer.";
  const failed = r.fail();
  if (failed) return failed;
  if (!(await allow(`signup:${await clientKey()}`, 10, 60))) return SLOW_DOWN;

  const badCode = { error: "Vérifiez les champs signalés.", fields: { code: "Code inconnu, déjà utilisé, ou cotisation expirée." } };
  const [member] = await q("select 1 from members where code = $1 and user_id is null and covered(paid_until)", [code]);
  if (!member) return badCode;

  const hash = await hashPassword(pwd);
  let id = "";
  try {
    id = await tx(async (c) => {
      const u = (await c.query("insert into users (email, password_hash) values ($1, $2) returning id", [email, hash])).rows[0].id;
      await c.query("insert into sites (user_id, slug, name, discipline) values ($1, $2, $3, $4)", [u, slug, name, discipline]);
      const { rowCount } = await c.query("update members set user_id = $2 where code = $1 and user_id is null and covered(paid_until)", [code, u]);
      if (!rowCount) throw new Error("CODE");
      return u;
    });
  } catch (e) {
    if ((e as Error).message === "CODE") return badCode;
    const c = uniqueViolation(e);
    if (c === "sites_slug_key") return { error: "Vérifiez les champs signalés.", fields: { slug: "Cette adresse est déjà prise." } };
    if (c === "users_email_key") return { error: "Vérifiez les champs signalés.", fields: { email: "Un compte existe déjà avec cette adresse." } };
    throw e;
  }
  await createSession(id);
  redirect("/espace");
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const email = reader(f).raw("email").toLowerCase().slice(0, 254);
  if (!(await allow(`login:${sha256(email)}`, 10, 15)) || !(await allow(`login-ip:${await clientKey()}`, 40, 15))) return SLOW_DOWN;
  const [u] = await q<{ id: string; password_hash: string }>("select id, password_hash from users where email = $1", [email]);
  if (!(await verifyPassword(String(f.get("password") ?? "").slice(0, 200), u?.password_hash))) return { error: "Adresse e-mail ou mot de passe incorrect." };
  await createSession(u.id);
  redirect("/espace");
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function forgotPassword(_: FormState, f: FormData): Promise<FormState> {
  const r = reader(f);
  const email = r.email();
  const failed = r.fail();
  if (failed) return failed;
  if (!(await allow(`forgot:${sha256(email)}`, 3, 60)) || !(await allow(`forgot-ip:${await clientKey()}`, 15, 60))) return SLOW_DOWN;
  const [u] = await q<{ id: string }>("select id from users where email = $1", [email]);
  if (u) {
    const token = newToken();
    await q("delete from password_resets where user_id = $1 or expires_at < now()", [u.id]);
    await q("insert into password_resets values ($1, $2, now() + interval '1 hour')", [sha256(token), u.id]);
    await sendMail(email, `Nouveau mot de passe ${config.name}`, `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable une heure) :\n${config.url}/reinitialiser?jeton=${token}\n\nSi vous n'avez rien demandé, ignorez ce message.`);
  }
  return { ok: "Si un compte existe avec cette adresse, un lien vient d'y être envoyé. Il est valable une heure." };
}

export async function resetPassword(_: FormState, f: FormData): Promise<FormState> {
  const r = reader(f);
  const pwd = password(r, f);
  const failed = r.fail();
  if (failed) return failed;
  const hash = await hashPassword(pwd);
  const id = await tx(async (c) => {
    const u = (await c.query("delete from password_resets where token_hash = $1 and expires_at > now() returning user_id", [sha256(r.raw("token"))])).rows[0]?.user_id;
    if (!u) return null;
    await c.query("update users set password_hash = $2 where id = $1", [u, hash]);
    await c.query("delete from sessions where user_id = $1", [u]);
    return u as string;
  });
  if (!id) return { error: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau." };
  await createSession(id);
  redirect("/espace");
}

async function checkPassword(userId: string, f: FormData, k: string): Promise<FormState | null> {
  if (!(await allow(`confirm:${userId}`, 10, 15))) return SLOW_DOWN;
  const [u] = await q<{ password_hash: string }>("select password_hash from users where id = $1", [userId]);
  return (await verifyPassword(String(f.get(k) ?? "").slice(0, 200), u?.password_hash)) ? null : { error: "Mot de passe actuel incorrect.", fields: { [k]: "Mot de passe incorrect." } };
}

export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const r = reader(f);
  const pwd = password(r, f);
  const failed = r.fail() ?? (await checkPassword(u.id, f, "current"));
  if (failed) return failed;
  await q("update users set password_hash = $2 where id = $1", [u.id, await hashPassword(pwd)]);
  await q("delete from sessions where user_id = $1", [u.id]);
  await createSession(u.id);
  return { ok: "Mot de passe modifié. Vos autres appareils ont été déconnectés." };
}

export async function deleteAccount(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const failed = await checkPassword(u.id, f, "confirm");
  if (failed) return failed;
  await endSession();
  await q("delete from users where id = $1", [u.id]);
  redirect("/");
}
