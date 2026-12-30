import "server-only";
import { neon } from "@neondatabase/serverless";

export const hasDb = Boolean(process.env.DATABASE_URL);

export function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL manquante");
  return neon(process.env.DATABASE_URL);
}
