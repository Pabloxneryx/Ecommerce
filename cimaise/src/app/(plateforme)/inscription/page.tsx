import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/SignUpForm";
import { getUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";

export const metadata: Metadata = { title: "Créer mon site" };

export default async function Page() {
  if (await getUser()) redirect("/espace");
  return (
    <div className="wrap narrow page">
      <h1>Créer mon site</h1>
      <p className="lead">C&apos;est gratuit pour le moment, sans carte bancaire. Votre site reste un brouillon tant que vous ne le mettez pas en ligne.</p>
      <SignUpForm address={siteUrl("*").replace(/^https?:\/\//, "")} />
      <p>Déjà un compte ? <Link href="/connexion">Se connecter</Link></p>
    </div>
  );
}
