import type { Metadata } from "next";
import Link from "next/link";
import { hasDb, sql } from "@/lib/db";
import { price } from "@/lib/format";
import { site } from "@/lib/site";
import { ClearCart } from "./ClearCart";

export const metadata: Metadata = { title: "Merci pour votre commande", robots: { index: false } };

type Order = { id: string; status: string; first_name: string; email: string; total: number; shipping: number; discount: number };
type Item = { name: string; qty: number; unit_price: number };

export default async function MerciPage({ searchParams }: PageProps<"/commande/merci">) {
  const raw = (await searchParams).id;
  const id = typeof raw === "string" && /^[0-9a-f-]{36}$/.test(raw) ? raw : null;
  let order: Order | null = null;
  let items: Item[] = [];
  if (id && hasDb) {
    const db = sql();
    order = ((await db`select id, status, first_name, email, total, shipping, discount from orders where id = ${id}`) as Order[])[0] ?? null;
    if (order) items = (await db`select name, qty, unit_price from order_items where order_id = ${id}`) as Item[];
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <ClearCart />
      <p className="text-5xl">🌙</p>
      <h1 className="mt-4 text-4xl text-night">{order ? `Merci ${order.first_name} !` : "Merci pour votre commande !"}</h1>
      {order?.status === "demo" && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Mode démonstration : aucun paiement n&apos;a été encaissé. Ajoutez votre clé Stripe pour activer les paiements réels.
        </p>
      )}
      <p className="mt-4 text-ink/75">
        {order ? <>Votre colis part sous 24 h ouvrées. Nous vous écrirons à <strong>{order.email}</strong> avec le numéro de suivi.</> : "Votre colis part sous 24 h ouvrées."}
      </p>
      {order && (
        <div className="mt-10 rounded-3xl bg-white p-6 text-left">
          <p className="text-xs uppercase tracking-widest text-muted">Commande n° {order.id.slice(0, 8).toUpperCase()}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.name} className="flex justify-between"><span>{i.qty} × {i.name}</span><span>{price(i.qty * i.unit_price)}</span></li>
            ))}
            {order.discount > 0 && <li className="flex justify-between text-emerald-700"><span>Réduction</span><span>−{price(order.discount)}</span></li>}
            <li className="flex justify-between"><span>Livraison</span><span>{order.shipping ? price(order.shipping) : "Offerte"}</span></li>
            <li className="flex justify-between border-t border-line pt-2 font-semibold"><span>Total</span><span>{price(order.total)}</span></li>
          </ul>
        </div>
      )}
      <p className="mt-10 text-sm text-muted">Une question ? <a href={`mailto:${site.email}`} className="underline">{site.email}</a></p>
      <Link href="/boutique" className="btn-ghost mt-6">Continuer mes achats</Link>
    </div>
  );
}
