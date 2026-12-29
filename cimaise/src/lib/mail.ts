import "server-only";

const KEY = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM;
const API = process.env.RESEND_BASE_URL || "https://api.resend.com";
export const canMail = Boolean(KEY && FROM);
/** En développement, les e-mails s'affichent dans la console : les formulaires restent utilisables. */
export const mailWorks = canMail || process.env.NODE_ENV !== "production";

export type Mail = { to: string; subject: string; text: string; headers?: Record<string, string> };

async function post(path: string, body: unknown) {
  try {
    const r = await fetch(API + path, { method: "POST", headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) console.error("Envoi d'e-mail refusé :", r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error("Envoi d'e-mail impossible :", e);
    return false;
  }
}

/** Envoie un lot d'e-mails, chacun à un seul destinataire. Renvoie le nombre accepté. */
export async function sendMails(mails: Mail[]) {
  if (!canMail) {
    if (process.env.NODE_ENV === "production") return 0;
    for (const m of mails) console.log(`\n[e-mail non envoyé] ${m.to}\n${m.subject}\n${m.text}\n`);
    return mails.length;
  }
  let sent = 0;
  for (let i = 0; i < mails.length; i += 100) {
    const lot = mails.slice(i, i + 100);
    if (await post("/emails/batch", lot.map((m) => ({ from: FROM, ...m })))) sent += lot.length;
  }
  return sent;
}

export const sendMail = async (to: string, subject: string, text: string) => (await sendMails([{ to, subject, text }])) === 1;
