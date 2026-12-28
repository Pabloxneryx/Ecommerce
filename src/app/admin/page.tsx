import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdmin, login, logout } from "@/lib/admin";
import { hasDb, sql } from "@/lib/db";
import { price } from "@/lib/format";
import { getProduct } from "@/lib/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

type OrderRow = { id: string; created_at: string; status: string; email: string; first_name: string; last_name: string; city: string; total: number; items: string; gift_message: string | null };
type ReviewRow = { id: number; product_slug: string; author: string; rating: number; title: string; body: string; approved: boolean; created_at: string };

const statuses: Record<string, string> = { demo: "Démo", pending: "En attente de paiement", paid: "Payée", shipped: "Expédiée", cancelled: "Annulée" };

async function doLogin(form: FormData) {
  "use server";
  const ok = await login(String(form.get("password") ?? ""));
  redirect(ok ? "/admin" : "/admin?erreur=1");
}
async function doLogout() {
  "use server";
  await logout();
  redirect("/admin");
}
async function setStatus(form: FormData) {
  "use server";
  if (!(await isAdmin())) return;
  const s = String(form.get("status"));
  if (!(s in statuses)) return;
  await sql()`update orders set status = ${s} where id = ${String(form.get("id"))}`;
  revalidatePath("/admin");
}
async function moderate(form: FormData) {
  "use server";
  if (!(await isAdmin())) return;
  const id = Number(form.get("id"));
  const slug = String(form.get("slug"));
  if (form.get("action") === "approve") await sql()`update reviews set approved = true where id = ${id}`;
  else await sql()`delete from reviews where id = ${id}`;
  revalidatePath(`/produits/${slug}`);
  revalidatePath("/admin");
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!process.env.ADMIN_PASSWORD) {
    return <Shell><p>Définissez la variable d&apos;environnement <code>ADMIN_PASSWORD</code> pour activer l&apos;administration.</p></Shell>;
  }
  if (!(await isAdmin())) {
    const err = (await searchParams).erreur;
    return (
      <Shell>
        <form action={doLogin} className="mx-auto max-w-sm space-y-3">
          <input name="password" type="password" required placeholder="Mot de passe" className="input" autoFocus />
          {err && <p className="text-sm text-red-700">Mot de passe incorrect</p>}
          <button className="btn-primary w-full">Se connecter</button>
        </form>
      </Shell>
    );
  }
  if (!hasDb) return <Shell><p>DATABASE_URL non configurée.</p></Shell>;

  const db = sql();
  const [o1, r1, s1, n1] = await Promise.all([
    db`select o.id, o.created_at, o.status, o.email, o.first_name, o.last_name, o.city, o.total, o.gift_message,
         coalesce(string_agg(i.qty || '× ' || i.name, ', '), '') as items
       from orders o left join order_items i on i.order_id = o.id
       group by o.id order by o.created_at desc limit 100`,
    db`select id, product_slug, author, rating, title, body, approved, created_at from reviews where approved = false order by created_at desc`,
    db`select count(*)::int as n, coalesce(sum(total),0)::int as revenue, coalesce(avg(total),0)::int as aov
       from orders where status in ('paid','shipped') and created_at > now() - interval '30 days'`,
    db`select count(*)::int as n from subscribers`,
  ]);
  const orders = o1 as OrderRow[];
  const reviews = r1 as ReviewRow[];
  const s = s1[0] as { n: number; revenue: number; aov: number };
  const subs = n1 as { n: number }[];

  return (
    <Shell>
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link href="/admin/musee" className="btn-ghost">Gérer le musée virtuel</Link>
        <form action={doLogout}><button className="text-sm underline">Déconnexion</button></form>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <Kpi label="CA payé (30 j)" value={price(s.revenue)} />
        <Kpi label="Commandes payées (30 j)" value={String(s.n)} />
        <Kpi label="Panier moyen" value={price(s.aov)} />
        <Kpi label="Abonnés newsletter" value={String(subs[0].n)} />
      </div>

      <h2 className="mb-4 mt-12 text-2xl text-night">Avis à modérer ({reviews.length})</h2>
      {reviews.length === 0 ? <p className="text-sm text-muted">Aucun avis en attente.</p> : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-2xl bg-white p-4 text-sm">
              <p className="text-xs text-muted">{getProduct(r.product_slug)?.name} · {r.author} · {"★".repeat(r.rating)}</p>
              <p className="mt-1 font-medium">{r.title}</p>
              <p className="text-ink/75">{r.body}</p>
              <form action={moderate} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="slug" value={r.product_slug} />
                <button name="action" value="approve" className="rounded-full bg-night px-4 py-1.5 text-xs text-sand">Publier</button>
                <button name="action" value="delete" className="rounded-full border border-line px-4 py-1.5 text-xs">Supprimer</button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mb-4 mt-12 text-2xl text-night">Commandes</h2>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
            <tr><th className="p-3">Date</th><th className="p-3">Client</th><th className="p-3">Articles</th><th className="p-3">Total</th><th className="p-3">Statut</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id} className="align-top">
                <td className="whitespace-nowrap p-3">{new Date(o.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}<br /><span className="text-xs text-muted">{o.id.slice(0, 8).toUpperCase()}</span></td>
                <td className="p-3">{o.first_name} {o.last_name}<br /><span className="text-xs text-muted">{o.email} · {o.city}</span>{o.gift_message && <p className="mt-1 text-xs">🎁 {o.gift_message}</p>}</td>
                <td className="p-3">{o.items}</td>
                <td className="p-3 font-medium">{price(o.total)}</td>
                <td className="p-3">
                  <form action={setStatus} className="flex gap-1">
                    <input type="hidden" name="id" value={o.id} />
                    <select name="status" defaultValue={o.status} className="rounded-lg border border-line px-2 py-1">
                      {Object.entries(statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button className="rounded-lg border border-line px-2">OK</button>
                  </form>
                </td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">Aucune commande pour le moment.</td></tr>}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="mb-10 text-4xl text-night">Administration</h1>
      {children}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-5">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}
