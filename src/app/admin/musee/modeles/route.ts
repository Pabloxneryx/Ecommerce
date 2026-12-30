import { isAdmin } from "@/lib/admin";
import { sql } from "@/lib/db";
import { museumReady, upgradeMuseum } from "@/lib/museum/data";

const MAX = 4_200_000; // Vercel refuse les requêtes de plus de 4,5 Mo.

// Reçoit une sculpture déjà allégée et compressée par le navigateur (voir components/museum/sculpture/format.ts).
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  if (!(await museumReady())) return Response.json({ error: "Le musée n'est pas encore initialisé." }, { status: 409 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return Response.json({ error: "Modèle trop lourd." }, { status: 413 });
  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length > MAX) return Response.json({ error: "Modèle trop lourd." }, { status: 413 });
  // Fichier compressé (gzip) ou, sur un ancien navigateur, format brut.
  if (!(bytes[0] === 0x1f && bytes[1] === 0x8b) && bytes.subarray(0, 4).toString("latin1") !== "SCU1") return Response.json({ error: "Format non pris en charge." }, { status: 415 });
  await upgradeMuseum();
  const [row] = await sql()`insert into museum_models (bytes) values (decode(${bytes.toString("base64")}, 'base64')) returning id`;
  return Response.json({ id: row.id });
}
