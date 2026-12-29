import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { readCode } from "@/lib/certificates";

export const metadata: Metadata = { title: "Vérifier un certificat", description: "Vérifiez un certificat d'authenticité à partir de son numéro." };

export default async function Page({ searchParams }: PageProps<"/certificat">) {
  const { code } = await searchParams;
  if (typeof code === "string" && readCode(code)) redirect(`/certificat/${readCode(code)}`);
  return (
    <div className="wrap narrow page">
      <h1>Vérifier un certificat</h1>
      <p className="lead">Saisissez le numéro inscrit sous le QR code.</p>
      <form className="form"><div className="field"><label htmlFor="code">Numéro du certificat</label><input id="code" name="code" required maxLength={20} placeholder="ABCD-EFGH-JKLM" autoCapitalize="characters" autoComplete="off" spellCheck={false} /></div><button className="btn">Vérifier</button></form>
    </div>
  );
}
