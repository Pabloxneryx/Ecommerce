import type { Metadata } from "next";
import Link from "next/link";
import { resetPassword } from "@/actions/account";
import { Field, Form, Status, Submit } from "@/components/Form";

export const metadata: Metadata = { title: "Nouveau mot de passe", referrer: "no-referrer", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/reinitialiser">) {
  const { jeton } = await searchParams;
  return (
    <div className="wrap narrow page">
      <h1>Nouveau mot de passe</h1>
      {typeof jeton !== "string" ? <p>Ce lien est incomplet. <Link href="/mot-de-passe-oublie">Demander un nouveau lien</Link></p> : (
        <Form action={resetPassword}>
          <input type="hidden" name="token" value={jeton} />
          <Field label="Nouveau mot de passe" name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" hint="10 caractères au minimum." />
          <Status />
          <Submit>Enregistrer</Submit>
        </Form>
      )}
    </div>
  );
}
