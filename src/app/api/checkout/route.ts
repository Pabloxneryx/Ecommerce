import { NextResponse } from "next/server";
import { quote, type CartLine } from "@/lib/pricing";
import { hasDb, sql } from "@/lib/db";
import { hasStripe, createCheckoutSession } from "@/lib/stripe";

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });

  const lines: CartLine[] = Array.isArray(body.lines)
    ? body.lines.map((l: CartLine) => ({ slug: String(l.slug), qty: Number(l.qty) || 0 }))
    : [];
  // Les prix sont toujours recalculés côté serveur à partir du catalogue.
  const q = quote(lines, body.code);
  if (q.lines.length === 0) return NextResponse.json({ error: "Panier vide" }, { status: 400 });

  const c = {
    email: str(body.email, 200).toLowerCase(),
    firstName: str(body.firstName, 80),
    lastName: str(body.lastName, 80),
    address: str(body.address, 200),
    postalCode: str(body.postalCode, 12),
    city: str(body.city, 80),
    country: ["FR", "BE", "LU", "CH"].includes(body.country) ? body.country : "FR",
    phone: str(body.phone, 30) || null,
    giftMessage: str(body.giftMessage, 300) || null,
    newsletter: Boolean(body.newsletter),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email) || !c.firstName || !c.lastName || !c.address || !c.postalCode || !c.city) {
    return NextResponse.json({ error: "Merci de compléter tous les champs obligatoires." }, { status: 400 });
  }
  if (!hasDb) {
    return NextResponse.json({ error: "La boutique n'est pas encore connectée à sa base de données (DATABASE_URL)." }, { status: 503 });
  }

  const db = sql();
  const status = hasStripe ? "pending" : "demo";
  const [order] = (await db`
    insert into orders (status, email, first_name, last_name, address, postal_code, city, country, phone, gift_message, discount_code, subtotal, discount, shipping, total, newsletter)
    values (${status}, ${c.email}, ${c.firstName}, ${c.lastName}, ${c.address}, ${c.postalCode}, ${c.city}, ${c.country}, ${c.phone}, ${c.giftMessage}, ${q.discountCode}, ${q.subtotal}, ${q.discount}, ${q.shipping}, ${q.total}, ${c.newsletter})
    returning id`) as { id: string }[];

  for (const l of q.lines) {
    await db`insert into order_items (order_id, product_slug, name, unit_price, qty) values (${order.id}, ${l.slug}, ${l.name}, ${l.unit}, ${l.qty})`;
  }
  if (c.newsletter) {
    await db`insert into subscribers (email, source) values (${c.email}, 'checkout') on conflict do nothing`;
  }

  if (!hasStripe) return NextResponse.json({ id: order.id });

  try {
    const origin = req.headers.get("origin") ?? new URL(req.url).origin;
    const session = await createCheckoutSession({
      orderId: order.id,
      email: c.email,
      items: q.lines.map((l) => ({ name: l.name, unit: l.unit, qty: l.qty })),
      discount: q.discount,
      shipping: q.shipping,
      origin,
    });
    await db`update orders set stripe_session_id = ${session.id} where id = ${order.id}`;
    return NextResponse.json({ id: order.id, url: session.url });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Le paiement est momentanément indisponible. Réessayez dans un instant." }, { status: 502 });
  }
}
