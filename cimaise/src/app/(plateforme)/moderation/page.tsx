import type { Metadata } from "next";
import { resolveReport, setSuspended } from "@/actions/public";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { formatDate } from "@/lib/options";

export const metadata: Metadata = { title: "Modération", robots: { index: false } };

type R = { id: number; email: string; reason: string; created_at: Date; slug: string; name: string; suspended: boolean };

function Suspend({ s }: { s: { slug: string; suspended: boolean } }) {
  return (
    <form action={setSuspended}>
      <input type="hidden" name="slug" value={s.slug} /><input type="hidden" name="suspended" value={s.suspended ? "0" : "1"} />
      <button className="btn small ghost">{s.suspended ? "Rétablir le site" : "Suspendre le site"}</button>
    </form>
  );
}

export default async function Page() {
  await requireAdmin();
  const reports = await q<R>("select r.id, r.email, r.reason, r.created_at, s.slug, s.name, s.suspended from reports r join sites s on s.user_id = r.user_id where not r.resolved order by r.created_at limit 100");
  const off = await q<{ slug: string; name: string; suspended: boolean }>("select slug, name, suspended from sites where suspended order by name");
  return (
    <div className="wrap page">
      <h1>Modération</h1>
      <h2>Signalements à traiter</h2>
      {!reports.length && <p className="empty">Aucun signalement en attente.</p>}
      <ul className="rows">
        {reports.map((r) => (
          <li key={r.id}>
            <div className="grow"><strong><a href={`/a/${r.slug}`}>{r.name}</a></strong><p className="pre">{r.reason}</p><small>{formatDate(r.created_at)}, <a href={`mailto:${r.email}`}>{r.email}</a></small></div>
            <Suspend s={r} />
            <form action={resolveReport}><input type="hidden" name="id" value={r.id} /><button className="btn small">Classer</button></form>
          </li>
        ))}
      </ul>
      {off.length > 0 && <><h2>Sites suspendus</h2><ul className="rows">{off.map((s) => <li key={s.slug}><div className="grow"><a href={`/a/${s.slug}`}>{s.name}</a></div><Suspend s={s} /></li>)}</ul></>}
    </div>
  );
}
