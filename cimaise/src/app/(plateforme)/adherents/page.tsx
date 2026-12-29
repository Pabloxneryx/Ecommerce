import type { Metadata } from "next";
import { deleteMember, saveMembers, setPaidUntil } from "@/actions/members";
import { ConfirmButton } from "@/components/ConfirmButton";
import { CopyButton } from "@/components/CopyButton";
import { Field, Form, Status, Submit } from "@/components/Form";
import { requireAdmin } from "@/lib/auth";
import { config } from "@/lib/config";
import { q } from "@/lib/db";
import { formatDays } from "@/lib/i18n";
import { canMail } from "@/lib/mail";

export const metadata: Metadata = { title: "Adhérents", robots: { index: false } };

type M = { id: number; name: string; email: string; until: string; code: string; joined: boolean; slug: string | null; late: boolean; soon: boolean; active: boolean };

const reminder = (m: M) =>
  `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Votre cotisation")}&body=${encodeURIComponent(
    `Bonjour ${m.name},\n\nVotre cotisation à ${config.association} ${m.late ? "a pris fin" : "prend fin"} le ${formatDays(m.until, m.until)}. Renouvelez-la pour garder votre site en ligne.${config.joinUrl ? `\n${config.joinUrl}` : ""}\n\nÀ bientôt,\n${config.association.replace(/^l/, "L")}`)}`;

const invitation = (m: M, link: string) =>
  `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Votre site d'artiste sur ${config.name}`)}&body=${encodeURIComponent(
    `Bonjour ${m.name},\n\nVotre cotisation à ${config.association} vous donne droit à un site pour présenter vos œuvres. Créez-le avec ce lien personnel :\n${link}\n\nÀ bientôt,\n${config.association.replace(/^l/, "L")}`)}`;

export default async function Page({ searchParams }: PageProps<"/adherents">) {
  await requireAdmin();
  const { q: raw } = await searchParams;
  const search = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
  const members = await q<M>(
    `select m.id, m.name, m.email, m.code, to_char(m.paid_until, 'YYYY-MM-DD') as until, m.user_id is not null as joined, s.slug,
       m.paid_until < (now() at time zone 'Europe/Paris')::date as late, m.paid_until <= (now() at time zone 'Europe/Paris')::date + 30 as soon, covered(m.paid_until) as active
     from members m left join sites s on s.user_id = m.user_id
     where $1 = '' or strpos(lower(m.name || ' ' || m.email), lower($1)) > 0 order by lower(m.name), m.id limit 1000`, [search]);
  return (
    <div className="wrap page">
      <h1>Adhérents</h1>
      <p className="lead">Seules les personnes de cette liste peuvent créer un site. Il se masque 30 jours après la fin de cotisation et revient dès le renouvellement, sans rien perdre. {canMail ? "Des relances partent automatiquement 30 jours et 7 jours avant la fin, puis pendant le délai." : "Les relances automatiques attendent la configuration des e-mails ; le lien Relancer ouvre un message prêt à envoyer."}</p>
      <section className="narrow-form">
        <h2>Ajouter ou renouveler</h2>
        <Form action={saveMembers} clearOnSuccess>
          <Field as="textarea" label="Adhérents, un par ligne" name="list" rows={4} required placeholder="Camille Aubrac ; camille@exemple.fr" hint="Nom ; e-mail. Vous pouvez coller deux colonnes d'un tableur. Une adresse déjà connue est renouvelée." />
          <Field label="Cotisation valable jusqu'au" name="paid_until" type="date" required />
          <Status />
          <Submit>Enregistrer</Submit>
        </Form>
      </section>
      <h2>Liste</h2>
      <form className="filters" role="search"><div className="field"><label htmlFor="q">Rechercher</label><input id="q" name="q" type="search" defaultValue={search} placeholder="Nom ou e-mail" /></div><button className="btn small">Filtrer</button></form>
      {!members.length && <p className="empty">{search ? "Aucun adhérent ne correspond." : "Aucun adhérent pour l'instant."}</p>}
      <ul className="rows">
        {members.map((m) => {
          const link = `${config.url}/inscription?code=${m.code}`;
          return (
            <li key={m.id}>
              <div className="grow">
                <strong>{m.name}</strong><p>{m.email}</p>
                <small>{!m.active ? "Cotisation expirée" : m.late ? "À renouveler, délai de 30 jours en cours" : "À jour"}{m.joined ? "" : ", pas encore inscrit"}</small>
              </div>
              {m.slug ? <a href={`/a/${m.slug}`}>Voir le site</a> : m.active && <><a href={invitation(m, link)}>Inviter par e-mail</a><CopyButton text={link}>Copier l&apos;invitation</CopyButton></>}
              {m.soon && <a href={reminder(m)}>Relancer</a>}
              <form action={setPaidUntil} className="until">
                <input type="hidden" name="id" value={m.id} />
                <input key={m.until} type="date" name="paid_until" required defaultValue={m.until} aria-label={`Fin de cotisation de ${m.name}`} />
                <button className="btn small ghost">Modifier</button>
              </form>
              {!m.joined && <form action={deleteMember}><input type="hidden" name="id" value={m.id} /><ConfirmButton message={`Retirer ${m.name} de la liste ? Son invitation ne fonctionnera plus.`}>Retirer</ConfirmButton></form>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
