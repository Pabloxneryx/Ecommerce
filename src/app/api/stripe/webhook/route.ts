import { NextResponse } from "next/server";
import { verifyWebhook } from "@/lib/stripe";
import { hasDb, sql } from "@/lib/db";

// Configurez ce webhook dans Stripe : événement checkout.session.completed → /api/stripe/webhook
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const payload = await req.text();
  if (!secret || !verifyWebhook(payload, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }
  const event = JSON.parse(payload);
  if (event.type === "checkout.session.completed" && hasDb) {
    const s = event.data.object;
    const id = s.metadata?.order_id ?? s.client_reference_id;
    if (id && s.payment_status === "paid") {
      await sql()`update orders set status = 'paid' where id = ${id} and status = 'pending'`;
    }
  }
  return NextResponse.json({ received: true });
}
