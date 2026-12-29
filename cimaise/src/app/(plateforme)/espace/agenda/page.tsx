import type { Metadata } from "next";
import { addEvent, deleteEvent } from "@/actions/studio";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Field, Form, Status, Submit } from "@/components/Form";
import { requireUser } from "@/lib/auth";
import { getAssociationEvents, getEvents } from "@/lib/data";
import { EVENT_KINDS, eventKind, formatDays } from "@/lib/i18n";

export const metadata: Metadata = { title: "Agenda" };

export default async function Page() {
  const user = await requireUser();
  const events = [...(await getEvents(user.id, true)), ...(user.is_admin ? await getAssociationEvents() : [])].sort((a, b) => Number(a.past) - Number(b.past) || a.starts.localeCompare(b.starts));
  return (
    <>
      <h1>Agenda</h1>
      <p className="lead">Vos dates à venir s&apos;affichent sur votre site et dans l&apos;agenda commun. Elles disparaissent d&apos;elles-mêmes une fois passées.</p>
      <div className="two">
        <Form action={addEvent} clearOnSuccess>
          <Field as="select" label="Type" name="kind" defaultValue="exposition">{Object.entries(EVENT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Field>
          <Field label="Titre" name="title" required maxLength={160} />
          <div className="line"><Field label="Début" name="starts" type="date" required /><Field label="Fin" name="ends" type="date" hint="Vide si c'est un seul jour." /></div>
          <Field label="Horaires (facultatif)" name="hours" maxLength={80} placeholder="De 14 h à 19 h" />
          <div className="line"><Field label="Lieu" name="venue" maxLength={160} /><Field label="Ville" name="city" maxLength={80} /></div>
          <Field label="Lien (facultatif)" name="url" maxLength={300} />
          <Field as="textarea" label="Précisions (facultatif)" name="description" rows={3} maxLength={2000} />
          {user.is_admin && <label className="check"><input type="checkbox" name="association" /> Publier au nom de l&apos;association</label>}
          <Status />
          <Submit>Ajouter</Submit>
        </Form>
        {!events.length ? <p className="empty">Aucune date pour l&apos;instant.</p> : (
          <ul className="rows">
            {events.map((e) => <li key={e.id}><div className="grow"><strong>{e.title}</strong><p>{formatDays(e.starts, e.ends)}</p><small>{[eventKind(e.kind), e.venue, e.city, !e.user_id && "association", e.past && "passé"].filter(Boolean).join(", ")}</small></div>
              <form action={deleteEvent}><input type="hidden" name="id" value={e.id} /><ConfirmButton message={`Supprimer « ${e.title} » ?`}>Supprimer</ConfirmButton></form></li>)}
          </ul>
        )}
      </div>
    </>
  );
}
