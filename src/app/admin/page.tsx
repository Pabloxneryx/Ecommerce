import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, login } from "@/lib/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

async function doLogin(form: FormData) {
  "use server";
  const ok = await login(String(form.get("password") ?? ""));
  redirect(ok ? "/admin/musee" : "/admin?erreur=1");
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (await isAdmin()) redirect("/admin/musee");
  const wrong = (await searchParams).erreur;
  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <h1 className="text-4xl">Administration</h1>
      {process.env.ADMIN_PASSWORD ? (
        <form action={doLogin} className="mt-8">
          <label htmlFor="password" className="block text-sm font-semibold">Mot de passe</label>
          <input id="password" name="password" type="password" required autoFocus autoComplete="current-password" aria-describedby={wrong ? "erreur" : undefined} className="m-input mt-2" />
          {wrong && <p id="erreur" role="alert" className="mt-2 text-sm text-red-700">Mot de passe incorrect.</p>}
          <button className="m-btn mt-4 w-full">Se connecter</button>
        </form>
      ) : <p className="mt-6 leading-relaxed">Définissez la variable d&apos;environnement <code>ADMIN_PASSWORD</code> pour activer l&apos;administration.</p>}
    </div>
  );
}
