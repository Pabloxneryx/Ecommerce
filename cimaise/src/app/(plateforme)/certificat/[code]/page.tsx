import type { Metadata } from "next";
import Link from "next/link";
import { findCertificate, readCode } from "@/lib/certificates";
import { config } from "@/lib/config";
import { formatDays } from "@/lib/i18n";

export const metadata: Metadata = { title: "Certificat d'authenticité", robots: { index: false } };

export default async function Page({ params }: PageProps<"/certificat/[code]">) {
  const code = readCode((await params).code);
  const c = await findCertificate(code);
  if (!c) return (
    <div className="wrap narrow page">
      <h1>Certificat introuvable</h1>
      <p className="notice bad">Aucun certificat ne porte ce numéro. Vérifiez la saisie, puis contactez l&apos;artiste en cas de doute.</p>
      <p><Link href="/certificat">Saisir un autre numéro</Link></p>
    </div>
  );
  const rows = [["Artiste", c.artist], ["Titre", c.title], ["Technique", c.technique], ["Dimensions", c.size], ["Année", c.year], ["Exemplaire", c.edition || "Pièce unique"], ["Signature", c.signature], ["Établi le", formatDays(c.issued, c.issued)], ["Numéro", c.code]].filter(([, v]) => v);
  return (
    <div className="wrap page">
      <h1>Certificat d&apos;authenticité</h1>
      {c.revoked ? <p className="notice bad">Ce certificat a été annulé par l&apos;artiste. Il n&apos;est plus valable.</p> : <p className="notice ok">Ce certificat a bien été émis depuis le compte de l&apos;artiste. Comparez l&apos;œuvre et le document signé avec les informations ci-dessous.</p>}
      <div className="two cert">
        {c.has_image && <img src={`/certificat/${c.code}/image`} alt={c.title} />}
        <div>
          <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="fine">Certificat établi par l&apos;artiste, sous sa responsabilité. {config.association.replace(/^l/, "L")} n&apos;expertise pas les œuvres.</p>
        </div>
      </div>
    </div>
  );
}
