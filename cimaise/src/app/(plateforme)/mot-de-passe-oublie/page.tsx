import type { Metadata } from "next";
import { forgotPassword } from "@/actions/account";
import { Field, Form, Status, Submit } from "@/components/Form";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function Page() {
  return (
    <div className="wrap narrow page">
      <h1>Mot de passe oublié</h1>
      <p className="lead">Indiquez l&apos;e-mail de votre compte pour recevoir un lien.</p>
      <Form action={forgotPassword} hideOnSuccess>
        <Field label="E-mail" name="email" type="email" required autoComplete="email" />
        <Status />
        <Submit>Recevoir le lien</Submit>
      </Form>
    </div>
  );
}
