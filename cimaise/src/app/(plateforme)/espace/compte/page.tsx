import type { Metadata } from "next";
import { changePassword, deleteAccount } from "@/actions/account";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Field, Form, Status, Submit } from "@/components/Form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Compte" };

export default async function Page() {
  const user = await requireUser();
  return (
    <>
      <h1>Compte</h1>
      <p>Connecté avec {user.email}</p>
      <div className="two">
        <section>
          <h2>Changer de mot de passe</h2>
          <Form action={changePassword} clearOnSuccess>
            <Field label="Mot de passe actuel" name="current" type="password" required autoComplete="current-password" />
            <Field label="Nouveau mot de passe" name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" hint="10 caractères au minimum." />
            <Status />
            <Submit>Changer</Submit>
          </Form>
        </section>
        <section>
          <h2>Supprimer le compte</h2>
          <p>Votre site, vos œuvres, vos images, vos messages et vos certificats seront effacés. C&apos;est définitif. Les certificats déjà signés gardent leur valeur, mais leur QR code ne mènera plus à rien.</p>
          <Form action={deleteAccount}>
            <Field label="Mot de passe" name="confirm" type="password" required autoComplete="current-password" />
            <Status />
            <ConfirmButton message="Supprimer définitivement votre compte et tout son contenu ?" className="btn red">Supprimer mon compte</ConfirmButton>
          </Form>
        </section>
      </div>
    </>
  );
}
