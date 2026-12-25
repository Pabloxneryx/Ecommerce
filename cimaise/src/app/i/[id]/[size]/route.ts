import { q } from "@/lib/db";

export async function GET(_: Request, ctx: RouteContext<"/i/[id]/[size]">) {
  const { id, size } = await ctx.params;
  const missing = new Response("Image introuvable", { status: 404 });
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || !["m", "l"].includes(size)) return missing;
  const [row] = await q<{ data: Buffer }>(
    `select i.${size === "l" ? "large" : "medium"} as data from images i join sites s on s.user_id = i.user_id where i.id = $1::uuid and not s.suspended`, [id]);
  if (!row) return missing;
  // Un jour de cache : une image supprimée disparaît partout en 24 h au plus.
  return new Response(new Uint8Array(row.data), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
}
