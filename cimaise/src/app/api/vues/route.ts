import { allow, clientKey, getUser } from "@/lib/auth";
import { q } from "@/lib/db";

const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const { slug, work } = (await request.json().catch(() => null)) ?? {};
  if (typeof slug !== "string" || slug.length > 40 || !Number.isInteger(work) || work < 0 || work > 2147483647) return done();
  if (/bot|crawl|spider|preview|headless/i.test(request.headers.get("user-agent") ?? "bot")) return done();
  const [site] = await q<{ user_id: string }>("select user_id from sites where slug = $1 and site_public(user_id)", [slug]);
  if (!site || (await getUser())?.id === site.user_id) return done();
  const who = await clientKey();
  // Une même personne compte une fois par page et par demi-heure.
  if (!(await allow(`vues:${who}`, 200, 60)) || !(await allow(`vue:${who}:${slug}:${work}`, 1, 30))) return done();
  await q(
    `insert into views (user_id, day, artwork_id)
     select $1, (now() at time zone 'Europe/Paris')::date, $2 where $2 = 0 or exists (select 1 from artworks where id = $2 and user_id = $1 and visible)
     on conflict (user_id, day, artwork_id) do update set count = views.count + 1`, [site.user_id, work]);
  return done();
}
