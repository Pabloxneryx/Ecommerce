import { NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";
import { getProduct } from "@/lib/products";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Les avis sont enregistrés non approuvés ; ils sont publiés depuis /admin après vérification.
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || b.website) return NextResponse.json({ ok: true }); // pot de miel anti-spam
  const slug = str(b.slug, 80);
  const rating = Math.round(Number(b.rating));
  const author = str(b.author, 60);
  const email = str(b.email, 200).toLowerCase();
  const title = str(b.title, 100);
  const body = str(b.body, 2000);
  if (!getProduct(slug) || !(rating >= 1 && rating <= 5) || !author || !title || body.length < 20 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Avis incomplet" }, { status: 400 });
  }
  if (!hasDb) return NextResponse.json({ error: "Base de données non configurée" }, { status: 503 });
  await sql()`insert into reviews (product_slug, author, email, rating, title, body) values (${slug}, ${author}, ${email}, ${rating}, ${title}, ${body})`;
  return NextResponse.json({ ok: true });
}
