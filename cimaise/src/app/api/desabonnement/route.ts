import { q } from "@/lib/db";

// Désinscription en un clic des messageries (en-tête List-Unsubscribe).
export async function POST(request: Request) {
  await q("delete from followers where token = $1", [new URL(request.url).searchParams.get("jeton") ?? ""]);
  return new Response("Désinscription enregistrée.");
}

export const GET = (request: Request) => Response.redirect(new URL(`/suivre?fin=1&jeton=${encodeURIComponent(new URL(request.url).searchParams.get("jeton") ?? "")}`, process.env.APP_URL || request.url));
