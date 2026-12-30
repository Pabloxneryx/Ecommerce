import { museumReady, UUID } from "@/lib/museum/data";
import { sql } from "@/lib/db";

export async function GET(_: Request, ctx: RouteContext<"/api/musee/modeles/[id]">) {
  const { id } = await ctx.params;
  const missing = () => new Response("Modèle introuvable", { status: 404 });
  if (!UUID.test(id) || !(await museumReady())) return missing();
  // Un musée sans sculpture peut ne pas encore avoir cette table.
  const [table] = await sql()`select to_regclass('museum_models') is not null as ok`;
  if (!table.ok) return missing();
  const [row] = await sql()`select encode(bytes, 'base64') as data from museum_models where id = ${id}`;
  if (!row) return missing();
  return new Response(Buffer.from(row.data as string, "base64"), {
    headers: {
      "Content-Type": "application/octet-stream",
      // Un modèle n'est jamais modifié : le remplacer crée un nouvel identifiant.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
