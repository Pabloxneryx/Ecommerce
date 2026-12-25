import type { Metadata } from "next";
import { sendMessage } from "@/actions/public";
import { Field, Form, Status, Submit } from "@/components/Form";
import { config, siteUrl } from "@/lib/config";
import { getWork, loadSite } from "@/lib/data";

type P = PageProps<"/a/[slug]/contact">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  return { title: "Contact", alternates: { canonical: `${siteUrl((await params).slug)}/contact` } };
}

export default async function Page({ params, searchParams }: P) {
  const { site } = await loadSite((await params).slug);
  const work = await getWork(site.user_id, Number((await searchParams).oeuvre));
  return (
    <div className="contact">
      <div>
        <h1>Écrire à {site.name}</h1>
        {work && (
          <figure>
            {work.images[0] && <img src={work.images[0].src} width={work.images[0].width} height={work.images[0].height} alt="" />}
            <figcaption>À propos de « {work.title} »</figcaption>
          </figure>
        )}
      </div>
      <Form action={sendMessage} hideOnSuccess>
        <input type="hidden" name="slug" value={site.slug} />
        <input type="hidden" name="work" value={work?.id ?? ""} />
        <div className="trap" aria-hidden="true"><label>Ne pas remplir <input name="site_web" tabIndex={-1} autoComplete="off" /></label></div>
        <Field label="Votre nom" name="name" autoComplete="name" required maxLength={100} />
        <Field label="Votre e-mail" name="email" type="email" autoComplete="email" required />
        <Field as="textarea" label="Message" name="body" rows={7} required maxLength={4000} defaultValue={work ? `Bonjour,\n\nJe m'intéresse à « ${work.title} ». ` : ""} />
        <Status />
        <Submit className="site-btn">Envoyer</Submit>
        <p className="fine">Vos coordonnées sont transmises à l&apos;artiste pour vous répondre, et à personne d&apos;autre. <a href={`${config.url}/legal/confidentialite`}>Confidentialité</a></p>
      </Form>
    </div>
  );
}
