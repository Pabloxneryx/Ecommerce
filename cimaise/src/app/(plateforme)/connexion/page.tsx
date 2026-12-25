import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/actions/account";
import { Field, Form, Status, Submit } from "@/components/Form";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion" };

export default async function Page() {
  if (await getUser()) redirect("/espace");
  return (
    <div className="wrap narrow page">
      <h1>Connexion</h1>
      <Form action={signIn}>
        <Field label="E-mail" name="email" type="email" required autoComplete="email" />
        <Field label="Mot de passe" name="password" type="password" required autoComplete="current-password" />
        <Status />
        <Submit>Se connecter</Submit>
      </Form>
      <p><Link href="/mot-de-passe-oublie">Mot de passe oublié</Link></p>
      <p>Pas encore de compte ? <Link href="/inscription">Créer mon site</Link></p>
    </div>
  );
}
