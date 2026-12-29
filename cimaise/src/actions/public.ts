"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { allow, clientKey, newToken, requireAdmin, sha256 } from "@/lib/auth";
import { config } from "@/lib/config";
import { q } from "@/lib/db";
import { reader, type FormState } from "@/lib/form";
import { say } from "@/lib/i18n";
import { mailWorks, sendMail } from "@/lib/mail";

/** Traduit la réponse d'un formulaire affiché sur un site en anglais. */
function inLang(s: FormState, f: FormData): FormState {
  const lang = f.get("lang") === "en" ? "en" : "fr";
  return { ok: s.ok && say(s.ok, lang), error: s.error && say(s.error, lang), fields: s.fields && Object.fromEntries(Object.entries(s.fields).map(([k, v]) => [k, say(v, lang)])) };
}

export const sendMessage = async (_: FormState, f: FormData) => inLang(await message(f), f);
export const follow = async (_: FormState, f: FormData) => inLang(await subscribe(f), f);

async function subscribe(f: FormData): Promise<FormState> {
  const r = reader(f);
  const email = r.email();
  const failed = r.fail();
  if (failed) return failed;
  const ok = { ok: "Presque fini : ouvrez le lien que nous venons de vous envoyer par e-mail." };
  if (r.raw("site_web")) return ok;
  if (!mailWorks) return { error: "L'abonnement est indisponible pour le moment." };
  if (!(await allow(`suivre:${await clientKey()}`, 10, 60)) || !(await allow(`suivre:${sha256(email)}`, 5, 60))) return { error: "Trop de demandes. Réessayez dans une heure." };
  const [row] = await q<{ token: string; confirmed: boolean; name: string }>(
    `insert into followers (user_id, email, token) select user_id, $2, $3 from sites where slug = $1 and site_public(user_id)
     on conflict (user_id, email) do update set email = excluded.email
     returning token, confirmed, (select name from sites s where s.user_id = followers.user_id) as name`, [r.raw("slug"), email, newToken()]);
  // Même réponse si la personne est déjà abonnée : on ne révèle pas qui suit qui.
  if (row && !row.confirmed) await sendMail(email, `Confirmez votre abonnement à ${row.name}`, `Bonjour,\n\nPour recevoir les actualités de ${row.name}, confirmez votre adresse ici :\n${config.url}/suivre?jeton=${row.token}\n\nSi vous n'avez rien demandé, ignorez ce message : vous ne recevrez rien d'autre.`);
  return ok;
}

export async function confirmFollow(f: FormData) {
  await q("update followers set confirmed = true where token = $1", [String(f.get("jeton"))]);
  redirect("/suivre?etat=confirme");
}

export async function unfollow(f: FormData) {
  await q("delete from followers where token = $1", [String(f.get("jeton"))]);
  redirect("/suivre?etat=fini");
}

async function message(f: FormData): Promise<FormState> {
  const r = reader(f);
  const name = r.text("name", 100, "Indiquez votre nom.");
  const email = r.email();
  const body = r.text("body", 4000, "Écrivez votre message.");
  const failed = r.fail();
  if (failed) return failed;
  const ok = { ok: "Message envoyé. L'artiste vous répondra directement par e-mail." };
  if (r.raw("site_web")) return ok; // Piège à robots : ce champ est invisible.
  if (!(await allow(`msg:${await clientKey()}`, 8, 60))) return { error: "Vous avez envoyé beaucoup de messages. Réessayez dans une heure." };
  const [to] = await q<{ email: string }>(
    `with m as (
       insert into messages (user_id, artwork_id, name, email, body)
       select s.user_id, (select id from artworks where id = $2 and user_id = s.user_id and visible), $3, $4, $5
       from sites s where s.slug = $1 and s.published and not s.suspended and member_active(s.user_id) returning user_id)
     select u.email from m join users u on u.id = m.user_id`,
    [r.raw("slug"), Math.min(Number(r.raw("work")) || 0, 2147483647), name, email, body]);
  if (!to) return { error: "Ce site n'est pas en ligne : le message n'a pas été envoyé." };
  await sendMail(to.email, `Nouveau message de ${name}`, `${name} (${email}) vous écrit depuis votre site :\n\n${body}\n\nVos messages : ${config.url}/espace/messages`);
  return ok;
}

export async function report(_: FormState, f: FormData): Promise<FormState> {
  const r = reader(f);
  const email = r.email();
  const reason = r.text("reason", 4000, "Expliquez ce qui pose problème.");
  const failed = r.fail();
  if (failed) return failed;
  if (!(await allow(`report:${await clientKey()}`, 5, 60))) return { error: "Trop de signalements. Réessayez dans une heure." };
  const rows = await q("insert into reports (user_id, email, reason) select user_id, $2, $3 from sites where slug = $1 returning id", [r.raw("slug"), email, reason]);
  return rows.length ? { ok: "Signalement reçu. Merci, nous allons l'examiner." } : { error: "Site introuvable : vérifiez son adresse." };
}

export async function setSuspended(f: FormData) {
  await requireAdmin();
  await q("update sites set suspended = $2 where slug = $1", [String(f.get("slug")), f.get("suspended") === "1"]);
  refresh();
}

export async function resolveReport(f: FormData) {
  await requireAdmin();
  await q("update reports set resolved = true where id = $1", [Number(f.get("id")) || 0]);
  refresh();
}
