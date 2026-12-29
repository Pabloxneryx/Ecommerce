import crypto from "node:crypto";
import { config } from "@/lib/config";
import { q } from "@/lib/db";
import { formatDays } from "@/lib/i18n";
import { canMail, sendMail } from "@/lib/mail";

export const maxDuration = 60;

const digest = (s: string) => crypto.createHash("sha256").update(s).digest();
const asso = config.association;
const TEXTS = {
  j30: ["Votre cotisation se termine bientôt", (d: string) => `Votre cotisation à ${asso} se termine le ${d}. Renouvelez-la pour garder votre site en ligne.`],
  j7: ["Plus que quelques jours pour renouveler", (d: string) => `Votre cotisation à ${asso} se termine le ${d}.`],
  retard: ["Votre cotisation est terminée", (d: string) => `Votre cotisation à ${asso} a pris fin le ${d}. Votre site reste en ligne 30 jours après cette date, le temps de renouveler.`],
  dernier: ["Votre site va être masqué", (d: string) => `Votre cotisation à ${asso} a pris fin le ${d}. Sans renouvellement, votre site sera masqué au public dans les prochains jours. Rien ne sera effacé.`],
} as const;

/** Lancé chaque matin par Vercel (vercel.json) : relances de cotisation et ménage. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !crypto.timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return new Response("Accès refusé", { status: 401 });

  await q("delete from rate_limits where reset_at < now()");
  await q("delete from sessions where expires_at < now()");
  await q("delete from password_resets where expires_at < now()");
  await q("delete from followers where not confirmed and created_at < now() - interval '7 days'");

  let sent = 0;
  if (canMail) {
    const due = await q<{ id: number; name: string; email: string; until: string; kind: keyof typeof TEXTS }>(
      `with d as (select id, name, email, paid_until, paid_until - (now() at time zone 'Europe/Paris')::date as days from members),
       k as (select *, case when days between 8 and 30 then 'j30' when days between 0 and 7 then 'j7' when days between -23 and -1 then 'retard' when days between -30 and -24 then 'dernier' end as kind from d)
       select id, name, email, to_char(paid_until, 'YYYY-MM-DD') as until, kind from k
       where kind is not null and not exists (select 1 from reminders r where r.member_id = k.id and r.paid_until = k.paid_until and r.kind = k.kind) order by paid_until limit 80`);
    for (const m of due) {
      const [subject, text] = TEXTS[m.kind];
      const link = config.joinUrl ? `\n\nPour renouveler : ${config.joinUrl}` : "";
      const [mine] = await q("insert into reminders (member_id, paid_until, kind) values ($1, $2, $3) on conflict do nothing returning 1", [m.id, m.until, m.kind]);
      if (!mine) continue;
      if (await sendMail(m.email, subject, `Bonjour ${m.name},\n\n${text(formatDays(m.until, m.until))}${link}\n\nSi vous venez de renouveler, ignorez ce message.\n\n${asso.replace(/^l/, "L")}`)) sent++;
      else await q("delete from reminders where member_id = $1 and paid_until = $2 and kind = $3", [m.id, m.until, m.kind]);
      await new Promise((ok) => setTimeout(ok, 550)); // Resend accepte deux envois par seconde.
    }
  }
  return Response.json({ relances: sent, email: canMail });
}
