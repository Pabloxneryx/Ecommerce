import type { Metadata } from "next";
import { sendMessage } from "@/actions/public";
import { Field, Form, Status, Submit } from "@/components/Form";
import { config } from "@/lib/config";
import { alternates, getWork, inLang, loadSite } from "@/lib/data";
import { ui } from "@/lib/i18n";

type P = PageProps<"/a/[slug]/contact">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { site, lang } = await loadSite((await params).slug);
  return { title: ui(lang).contact, alternates: alternates(site, lang, "/contact") };
}

export default async function Page({ params, searchParams }: P) {
  const { site, lang } = await loadSite((await params).slug);
  const t = ui(lang);
  const found = await getWork(site.user_id, Number((await searchParams).oeuvre));
  const work = found && inLang(found, lang);
  return (
    <div className="contact">
      <div>
        <h1>{t.write} {site.name}</h1>
        {work && (
          <figure>
            {work.images[0] && <img src={work.images[0].src} width={work.images[0].width} height={work.images[0].height} alt="" />}
            <figcaption>{t.regarding} « {work.title} »</figcaption>
          </figure>
        )}
      </div>
      <Form action={sendMessage} hideOnSuccess>
        <input type="hidden" name="slug" value={site.slug} />
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="work" value={work?.id ?? ""} />
        <div className="trap" aria-hidden="true"><label>{t.trap} <input name="site_web" tabIndex={-1} autoComplete="off" /></label></div>
        <Field label={t.name} name="name" autoComplete="name" required maxLength={100} />
        <Field label={t.email} name="email" type="email" autoComplete="email" required />
        <Field as="textarea" label={t.message} name="body" rows={7} required maxLength={4000} defaultValue={work ? t.hello(work.title) : ""} />
        <Status />
        <Submit className="site-btn" wait={t.wait}>{t.send}</Submit>
        <p className="fine">{t.privacy} <a href={`${config.url}/legal/confidentialite`}>{t.privacyLink}</a></p>
      </Form>
    </div>
  );
}
