// Donne l'accès à /adherents et /moderation. Usage : npm run admin -- adresse@exemple.fr
// Sans compte à cette adresse, crée d'abord une invitation pour s'inscrire.
import crypto from "node:crypto";
import { connect } from "./client.mjs";

const email = process.argv[2]?.trim().toLowerCase();
if (!email?.includes("@")) {
  console.error("Usage : npm run admin -- adresse@exemple.fr");
  process.exit(1);
}
const db = await connect();
const { rowCount } = await db.query("update users set is_admin = true where email = $1", [email]);
if (rowCount) console.log(`${email} administre maintenant la plateforme.`);
else {
  const { rows: [m] } = await db.query(
    `insert into members (name, email, paid_until, code) values ('Administration', $1, current_date + 365, $2)
     on conflict (email) do update set email = excluded.email returning code, user_id`, [email, crypto.randomBytes(12).toString("base64url")]);
  if (m.user_id) console.log("Cette personne a déjà un compte, avec une autre adresse : relancez avec celle-ci.");
  else console.log(`Pas encore de compte. Inscrivez-vous avec cette même adresse, puis relancez la commande :\n${process.env.APP_URL || "http://localhost:3000"}/inscription?code=${m.code}`);
}
await db.end();
