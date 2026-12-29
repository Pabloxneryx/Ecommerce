import type { Metadata } from "next";
import Link from "next/link";
import { VisitChart } from "@/components/VisitChart";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Statistiques" };

export default async function Page() {
  const user = await requireUser();
  const [days, works, [{ before }]] = await Promise.all([
    q<{ day: string; count: number }>(
      `select to_char(d, 'YYYY-MM-DD') as day, coalesce(sum(v.count), 0)::int as count
       from generate_series((now() at time zone 'Europe/Paris')::date - 29, (now() at time zone 'Europe/Paris')::date, interval '1 day') d
       left join views v on v.day = d::date and v.user_id = $1 group by d order by d`, [user.id]),
    q<{ id: number; title: string; count: number; src: string | null }>(
      `select w.id, w.title, sum(v.count)::int as count, (select '/i/' || i.id || '/m' from images i where i.artwork_id = w.id order by i.position limit 1) as src
       from views v join artworks w on w.id = v.artwork_id where v.user_id = $1 and v.day > (now() at time zone 'Europe/Paris')::date - 30 group by w.id order by count desc, w.id limit 10`, [user.id]),
    q<{ before: number }>("select coalesce(sum(count), 0)::int as before from views where user_id = $1 and day between (now() at time zone 'Europe/Paris')::date - 59 and (now() at time zone 'Europe/Paris')::date - 30", [user.id]),
  ]);
  const total = days.reduce((n, d) => n + d.count, 0);
  const top = works[0]?.count ?? 1;
  return (
    <>
      <h1>Statistiques</h1>
      <p className="big"><strong>{total.toLocaleString("fr-FR")}</strong> page{total > 1 ? "s" : ""} vue{total > 1 ? "s" : ""} en 30 jours{before > 0 && `, contre ${before.toLocaleString("fr-FR")} les 30 jours précédents`}</p>
      {total === 0 ? <p className="empty">Pas encore de visite. Partagez l&apos;adresse de votre site : les chiffres arrivent ici dès la première.</p> : (
        <>
          <VisitChart days={days} />
          <h2>Œuvres les plus vues</h2>
          {!works.length && <p>Aucune fiche d&apos;œuvre n&apos;a encore été ouverte.</p>}
          <ol className="rows ranks">
            {works.map((w) => <li key={w.id}><span className="row-pic small">{w.src && <img src={w.src} alt="" loading="lazy" />}</span><div className="grow"><Link href={`/espace/oeuvres/${w.id}`}>{w.title}</Link><span className="bar" style={{ width: `${(w.count / top) * 100}%` }} /></div><b>{w.count.toLocaleString("fr-FR")}</b></li>)}
          </ol>
        </>
      )}
      <p className="fine">Sont comptés l&apos;accueil de votre site et les fiches d&apos;œuvres. Une même personne compte une fois par page et par demi-heure. Vos propres visites, quand vous êtes connecté, ne comptent pas. Aucun cookie n&apos;est utilisé.</p>
    </>
  );
}
