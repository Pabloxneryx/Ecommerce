import { isAdmin } from "@/lib/admin";
import { sql } from "@/lib/db";
import { museumReady } from "@/lib/museum/data";

const MAX = 4_000_000; // Vercel refuse les requêtes de plus de 4,5 Mo.

/** Type réel d'après les premiers octets : on ne fait pas confiance au type annoncé. */
function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

// Sous /admin pour recevoir le cookie de session, limité à ce chemin.
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Session expirée : reconnectez-vous." }, { status: 401 });
  if (!(await museumReady())) return Response.json({ error: "Le musée n'est pas encore initialisé." }, { status: 409 });
  const form = await req.formData().catch(() => null);
  const full = form?.get("full");
  const small = form?.get("small");
  if (!(full instanceof File) || !(small instanceof File)) return Response.json({ error: "Image manquante." }, { status: 400 });
  if (full.size + small.size > MAX) return Response.json({ error: "Image trop lourde (4 Mo maximum)." }, { status: 413 });
  const [a, b] = await Promise.all([full, small].map(async (f) => Buffer.from(await f.arrayBuffer())));
  const mime = sniff(a);
  if (!mime || sniff(b) !== mime) return Response.json({ error: "Format non pris en charge." }, { status: 415 });
  const [row] = await sql()`
    insert into museum_images (mime, full_bytes, small_bytes)
    values (${mime}, decode(${a.toString("base64")}, 'base64'), decode(${b.toString("base64")}, 'base64')) returning id`;
  return Response.json({ id: row.id });
}
