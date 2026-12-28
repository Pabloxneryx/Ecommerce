import { museumReady, UUID } from "@/lib/museum/data";
import { sql } from "@/lib/db";

export async function GET(req: Request, ctx: RouteContext<"/api/musee/images/[id]">) {
  const { id } = await ctx.params;
  if (!UUID.test(id) || !(await museumReady())) return new Response("Image introuvable", { status: 404 });
  const small = new URL(req.url).searchParams.get("taille") === "petite";
  const [row] = small
    ? await sql()`select mime, encode(small_bytes, 'base64') as data from museum_images where id = ${id}`
    : await sql()`select mime, encode(full_bytes, 'base64') as data from museum_images where id = ${id}`;
  if (!row) return new Response("Image introuvable", { status: 404 });
  return new Response(Buffer.from(row.data as string, "base64"), {
    headers: {
      "Content-Type": row.mime as string,
      // Une image n'est jamais modifiée : la remplacer crée un nouvel identifiant.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
