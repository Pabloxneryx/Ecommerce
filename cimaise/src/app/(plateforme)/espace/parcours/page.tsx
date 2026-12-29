import type { Metadata } from "next";
import { addExhibition, deleteExhibition } from "@/actions/studio";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Field, Form, Status, Submit } from "@/components/Form";
import { requireUser } from "@/lib/auth";
import { getExhibitions } from "@/lib/data";

export const metadata: Metadata = { title: "Parcours" };

export default async function Page() {
  const shows = await getExhibitions((await requireUser()).id);
  return (
    <>
      <h1>Parcours</h1>
      <p className="lead">Vos expositions passées et en cours, pour votre page À propos. Les dates à venir se saisissent dans Agenda.</p>
      <div className="two">
        <Form action={addExhibition} clearOnSuccess>
          <div className="line">
            <Field label="Année" name="year" type="number" min={1900} max={2100} required className="short" />
            <Field as="select" label="Type" name="kind" defaultValue="collective"><option value="collective">Collective</option><option value="personnelle">Personnelle</option></Field>
          </div>
          <Field label="Titre" name="title" required maxLength={160} />
          <Field label="Lieu" name="venue" maxLength={160} />
          <Field label="Ville" name="city" maxLength={80} />
          <Status />
          <Submit>Ajouter</Submit>
        </Form>
        {shows.length === 0 ? <p className="empty">Vos expositions apparaîtront sur votre page À propos, de la plus récente à la plus ancienne.</p> : (
          <ul className="rows">
            {shows.map((s) => (
              <li key={s.id}><b>{s.year}</b><div className="grow"><strong>{s.title}</strong><p>{[s.venue, s.city].filter(Boolean).join(", ")}</p><small>{s.kind}</small></div>
                <form action={deleteExhibition}><input type="hidden" name="id" value={s.id} /><ConfirmButton message={`Supprimer « ${s.title} » ?`}>Supprimer</ConfirmButton></form></li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
