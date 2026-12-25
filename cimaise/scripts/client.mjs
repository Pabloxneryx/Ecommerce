import pg from "pg";

export async function connect() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL manquante (voir .env.example)");
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  return client;
}
