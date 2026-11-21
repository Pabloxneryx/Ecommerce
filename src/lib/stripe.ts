import "server-only";
import crypto from "node:crypto";

// Intégration Stripe minimale via l'API REST (pas de SDK nécessaire).
export const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);

type Item = { name: string; unit: number; qty: number };

function encode(obj: Record<string, string | number>) {
  return Object.entries(obj)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
}

export async function createCheckoutSession(opts: {
  orderId: string;
  email: string;
  items: Item[];
  discount: number;
  shipping: number;
  origin: string;
}) {
  const params: Record<string, string | number> = {
    mode: "payment",
    customer_email: opts.email,
    client_reference_id: opts.orderId,
    "metadata[order_id]": opts.orderId,
    success_url: `${opts.origin}/commande/merci?id=${opts.orderId}`,
    cancel_url: `${opts.origin}/commande?annule=1`,
    locale: "fr",
  };
  opts.items.forEach((it, i) => {
    params[`line_items[${i}][quantity]`] = it.qty;
    params[`line_items[${i}][price_data][currency]`] = "eur";
    params[`line_items[${i}][price_data][unit_amount]`] = it.unit;
    params[`line_items[${i}][price_data][product_data][name]`] = it.name;
  });
  if (opts.discount > 0) {
    params["discounts[0][coupon]"] = await createOneOffCoupon(opts.discount);
  }
  params["shipping_options[0][shipping_rate_data][type]"] = "fixed_amount";
  params["shipping_options[0][shipping_rate_data][display_name]"] =
    opts.shipping === 0 ? "Livraison offerte (Colissimo suivi)" : "Colissimo suivi";
  params["shipping_options[0][shipping_rate_data][fixed_amount][amount]"] = opts.shipping;
  params["shipping_options[0][shipping_rate_data][fixed_amount][currency]"] = "eur";

  const res = await stripe("checkout/sessions", params);
  return res as { id: string; url: string };
}

async function createOneOffCoupon(amountOff: number) {
  const c = (await stripe("coupons", { amount_off: amountOff, currency: "eur", duration: "once" })) as { id: string };
  return c.id;
}

async function stripe(path: string, params: Record<string, string | number>) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: encode(params),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message ?? "Erreur Stripe");
  return json;
}

/** Vérifie la signature d'un webhook Stripe (en-tête Stripe-Signature). */
export function verifyWebhook(payload: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = parts.t;
  const sigs = header
    .split(",")
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3));
  if (!t || sigs.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  return sigs.some((s) => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
