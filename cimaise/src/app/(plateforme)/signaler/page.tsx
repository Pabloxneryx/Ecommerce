import type { Metadata } from "next";
import { report } from "@/actions/public";
import { Field, Form, Status, Submit } from "@/components/Form";

export const metadata: Metadata = { title: "Signaler un contenu" };

export default async function Page({ searchParams }: PageProps<"/signaler">) {
  const { site } = await searchParams;
  return (
    <div className="wrap narrow page">
      <h1>Signaler un contenu</h1>
      <p className="lead">Œuvre copiée, contenu illégal, usurpation : dites-nous ce qui ne va pas et sur quelle page.</p>
      <Form action={report} hideOnSuccess>
        <Field label="Nom du site dans l'adresse" name="slug" required maxLength={40} defaultValue={typeof site === "string" ? site : ""} hint="Par exemple : camille-aubrac" />
        <Field label="Votre e-mail" name="email" type="email" required autoComplete="email" />
        <Field as="textarea" label="Que se passe-t-il ?" name="reason" rows={6} required maxLength={4000} />
        <Status />
        <Submit>Envoyer le signalement</Submit>
      </Form>
    </div>
  );
}
