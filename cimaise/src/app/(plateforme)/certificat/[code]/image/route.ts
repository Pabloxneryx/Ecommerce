import { q } from "@/lib/db";

export async function GET(_: Request, ctx: RouteContext<"/certificat/[code]/image">) {
  const [row] = await q<{ image: Buffer | null }>("select image from certificates c where code = $1 and not exists (select 1 from sites s where s.user_id = c.user_id and s.suspended)", [(await ctx.params).code]);
  if (!row?.image) return new Response("Image introuvable", { status: 404 });
  return new Response(new Uint8Array(row.image), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=3600", "x-robots-tag": "noindex" } });
}
