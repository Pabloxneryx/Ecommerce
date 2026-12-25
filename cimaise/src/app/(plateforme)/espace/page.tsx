import Link from "next/link";
import { moveWork } from "@/actions/studio";
import { workDeal, workMeta } from "@/components/SiteView";
import { requireUser } from "@/lib/auth";
import { getOwnSite, getWorks } from "@/lib/data";

export default async function Page() {
  const user = await requireUser();
  const [works, site] = await Promise.all([getWorks(user.id, true), getOwnSite(user.id)]);
  const steps: [boolean, string, string][] = [
    [works.length > 0, "Accrocher une première œuvre", "/espace/oeuvres/nouvelle"],
    [Boolean(site.bio), "Écrire votre biographie", "/espace/site"],
  ];
  return (
    <>
      <div className="head"><h1>Œuvres</h1><Link className="btn" href="/espace/oeuvres/nouvelle">Ajouter une œuvre</Link></div>
      {steps.some(([done]) => !done) && (
        <div className="steps"><strong>Avant d&apos;ouvrir au public</strong><ul>{steps.map(([done, label, href]) => <li key={label} className={done ? "done" : ""}>{done ? <span>{label}<span className="sr-only"> : fait</span></span> : <Link href={href}>{label}</Link>}</li>)}</ul></div>
      )}
      {works.length === 0 ? <p className="empty">Votre mur est vide. Une photo et un titre suffisent pour commencer.</p> : (
        <ol className="rows">
          {works.map((w, i) => (
            <li key={w.id}>
              <Link href={`/espace/oeuvres/${w.id}`} className="row-pic">{w.images[0] && <img src={w.images[0].src} alt="" loading="lazy" />}</Link>
              <div className="grow"><Link href={`/espace/oeuvres/${w.id}`}><strong>{w.title}</strong></Link><p>{workMeta(w)}</p><small>{[workDeal(w) || "Disponible", !w.visible && "masquée"].filter(Boolean).join(", ")}</small></div>
              <form action={moveWork} className="move">
                <input type="hidden" name="id" value={w.id} />
                <button name="dir" value="up" disabled={i === 0} aria-label={`Monter ${w.title}`}>↑</button>
                <button name="dir" value="down" disabled={i === works.length - 1} aria-label={`Descendre ${w.title}`}>↓</button>
              </form>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
