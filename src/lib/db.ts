import "server-only";
import { neon } from "@neondatabase/serverless";

export const hasDb = Boolean(process.env.DATABASE_URL);

export function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL manquante");
  return neon(process.env.DATABASE_URL);
}

export type Review = {
  id: number;
  product_slug: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
};

export async function getApprovedReviews(slug: string): Promise<Review[]> {
  if (!hasDb) return [];
  try {
    const rows = await sql()`
      select id, product_slug, author, rating, title, body, created_at
      from reviews where product_slug = ${slug} and approved = true
      order by created_at desc limit 50`;
    return rows as Review[];
  } catch {
    return [];
  }
}
