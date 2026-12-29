import { allow, getUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { jpegSize } from "@/lib/jpeg";

const MAX_IMAGES = 600;
const no = (error: string, status: number) => Response.json({ error }, { status });

// Le navigateur prépare deux JPEG (2000 px et 800 px) : l'envoi reste sous la limite de 4,5 Mo de Vercel.
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return no("Votre session a expiré. Reconnectez-vous.", 401);
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && URL.parse(origin)?.host !== host) return no("Origine refusée.", 403);
  if (Number(request.headers.get("content-length")) > 4_400_000) return no("Image trop lourde.", 413);
  if (!(await allow(`upload:${user.id}`, 300, 60))) return no("Beaucoup d'envois d'un coup. Réessayez dans une heure.", 429);

  const form = await request.formData().catch(() => null);
  const [large, medium] = await Promise.all(["large", "medium"].map(async (k) => {
    const v = form?.get(k);
    return v instanceof File && v.size <= 4_000_000 ? Buffer.from(await v.arrayBuffer()) : null;
  }));
  const size = large && jpegSize(large);
  const small = medium && jpegSize(medium);
  if (!size || !small || Math.max(size.width, size.height) > 2000 || Math.max(small.width, small.height) > 800) return no("Image illisible.", 400);

  // Images envoyées puis abandonnées avant l'enregistrement.
  await q("delete from images i where user_id = $1 and artwork_id is null and post_id is null and created_at < now() - interval '1 day' and not exists (select 1 from sites s where s.portrait_id = i.id)", [user.id]);
  const [row] = await q<{ id: string }>(
    `insert into images (user_id, width, height, large, medium) select $1, $2, $3, $4, $5
     where (select count(*) from images where user_id = $1) < $6 returning id`,
    [user.id, size.width, size.height, large, medium, MAX_IMAGES]);
  return row ? Response.json({ id: row.id, ...size }) : no(`Votre espace contient déjà ${MAX_IMAGES} images, le maximum.`, 409);
}
