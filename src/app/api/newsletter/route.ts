import { NextResponse } from "next/server";
import { hasDb, sql } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "E-mail invalide" }, { status: 400 });
  const source = typeof body?.source === "string" ? body.source.slice(0, 30) : null;
  if (hasDb) {
    await sql()`insert into subscribers (email, source) values (${email}, ${source}) on conflict do nothing`;
  }
  return NextResponse.json({ ok: true });
}
