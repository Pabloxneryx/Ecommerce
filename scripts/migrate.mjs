// Crée les tables du musée. Usage : DATABASE_URL=... npm run db:migrate
import { neon } from "@neondatabase/serverless";
import { museumSchema, museumUpgrades } from "../src/lib/museum/schema.mjs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manquante");
  process.exit(1);
}
const sql = neon(url);

for (const s of [...museumSchema, ...museumUpgrades]) await sql.query(s);
console.log("Migration terminée ✔");
