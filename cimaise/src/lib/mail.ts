import "server-only";

export const canMail = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/** Envoie un e-mail. En développement, sans clé, il s'affiche dans la console. */
export async function sendMail(to: string, subject: string, text: string) {
  if (!canMail) {
    if (process.env.NODE_ENV !== "production") console.log(`\n[e-mail non envoyé] ${to}\n${subject}\n${text}\n`);
    return;
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text }),
    });
    if (!r.ok) console.error("Envoi d'e-mail refusé :", r.status, await r.text());
  } catch (e) {
    console.error("Envoi d'e-mail impossible :", e);
  }
}
