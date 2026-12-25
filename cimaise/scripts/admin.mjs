// Donne l'accès à /moderation. Usage : npm run admin -- adresse@exemple.fr
import { connect } from "./client.mjs";

const email = process.argv[2]?.toLowerCase();
const db = await connect();
const { rowCount } = await db.query("update users set is_admin = true where email = $1", [email]);
await db.end();
console.log(rowCount ? `${email} peut maintenant modérer.` : "Aucun compte avec cette adresse.");
process.exit(rowCount ? 0 : 1);
