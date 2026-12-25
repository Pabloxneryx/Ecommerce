// Crée les tables. Peut être relancé sans risque.
import { readFile } from "node:fs/promises";
import { connect } from "./client.mjs";

const db = await connect();
await db.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
await db.end();
console.log("Tables prêtes.");
