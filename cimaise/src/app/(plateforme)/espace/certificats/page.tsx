import type { Metadata } from "next";
import Link from "next/link";
import { issueCertificate, revokeCertificate } from "@/actions/studio";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Field, Form, Status, Submit } from "@/components/Form";
import { requireUser } from "@/lib/auth";
import { getCertificates } from "@/lib/certificates";
import { getOwnSite, getWorks } from "@/lib/data";
import { formatDays } from "@/lib/i18n";

export const metadata: Metadata = { title: "Certificats" };

export default async function Page({ searchParams }: PageProps<"/espace/certificats">) {
  const user = await requireUser();
  const { oeuvre } = await searchParams;
  const [site, works, list] = await Promise.all([getOwnSite(user.id), getWorks(user.id, true), getCertificates(user.id)]);
  const today = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  return (
    <>
      <h1>Certificats d&apos;authenticité</h1>
      <p className="lead">Un document à remettre à l&apos;acquéreur. Imprimez-le et signez-le à la main : c&apos;est votre signature qui l&apos;engage. Son QR code permet de vérifier qu&apos;il vient bien de vous.</p>
      <div className="two">
        {!works.length ? <p className="empty">Ajoutez d&apos;abord une œuvre. <Link href="/espace/oeuvres/nouvelle">Ajouter une œuvre</Link></p> : (
          <Form action={issueCertificate}>
            <Field key={String(oeuvre)} as="select" label="Œuvre" name="work" defaultValue={typeof oeuvre === "string" ? oeuvre : undefined} hint="Vérifiez sa fiche avant : titre, technique, dimensions, année et image sont figés sur le certificat.">
              {works.map((w) => <option key={w.id} value={w.id}>{[w.title, w.year].filter(Boolean).join(", ")}</option>)}
            </Field>
            <Field label="Numéro d'exemplaire" name="edition" maxLength={40} placeholder="3/30, EA 1/4" hint="Pour un tirage ou une édition. Vide pour une pièce unique." />
            <Field label="Votre nom" name="artist" required maxLength={120} defaultValue={site.name} />
            <Field label="Emplacement de la signature (facultatif)" name="signature" maxLength={120} placeholder="En bas à droite, datée au dos" />
            <Field label="Acquéreur (facultatif)" name="owner" maxLength={120} hint="Avec son accord. Imprimé sur le certificat, jamais montré sur la page de vérification." />
            <div className="line"><Field label="Fait à" name="place" required maxLength={80} defaultValue={site.city} /><Field label="Le" name="issued" type="date" required defaultValue={today} /></div>
            <Status />
            <Submit>Établir le certificat</Submit>
          </Form>
        )}
        {!list.length ? <p className="empty">Aucun certificat pour l&apos;instant.</p> : (
          <ul className="rows">
            {list.map((c) => (
              <li key={c.id} className={c.revoked ? "revoked" : undefined}>
                <div className="grow"><strong>{c.title}</strong>
                  <p>{[c.edition ? `Exemplaire ${c.edition}` : "Pièce unique", c.owner].filter(Boolean).join(", ")}</p>
                  <small>{formatDays(c.issued, c.issued)}, nº <Link href={`/certificat/${c.code}`}>{c.code}</Link>{c.revoked && ", annulé"}</small></div>
                {!c.revoked && <><a href={`/espace/certificats/${c.id}`} download>PDF</a>
                  <form action={revokeCertificate}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Annuler le certificat de « ${c.title} » ? La page de vérification l'indiquera à toute personne qui scanne le QR code. C'est définitif.`}>Annuler</ConfirmButton></form></>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
