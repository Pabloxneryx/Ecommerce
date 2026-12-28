import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/SignUpForm";
import { getUser } from "@/lib/auth";
import { config, siteUrl } from "@/lib/config";

export const metadata: Metadata = { title: "Créer mon site" };

export default async function Page({ searchParams }: PageProps<"/inscription">) {
  const { code } = await searchParams;
  if (await getUser()) redirect("/espace");
  return (
    <div className="wrap narrow page">
      <h1>Créer mon site</h1>
      <p className="lead">{config.name} est gratuit et réservé aux adhérents de {config.association} à jour de cotisation.{config.joinUrl && <> <a href={config.joinUrl}>Voir le site de l&apos;association</a></>} Votre site reste un brouillon tant que vous ne le mettez pas en ligne.</p>
      <SignUpForm code={typeof code === "string" ? code.slice(0, 40) : ""} address={siteUrl("*").replace(/^https?:\/\//, "")} />
      <p>Déjà un compte ? <Link href="/connexion">Se connecter</Link></p>
    </div>
  );
}
