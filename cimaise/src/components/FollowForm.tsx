import { follow } from "@/actions/public";
import { ui, type Lang } from "@/lib/i18n";
import { mailWorks } from "@/lib/mail";
import { Field, Form, Status, Submit } from "./Form";

/** Absent tant que l'envoi d'e-mails n'est pas configuré. */
export function FollowForm({ slug, lang }: { slug: string; lang: Lang }) {
  if (!mailWorks) return null;
  const t = ui(lang);
  return (
    <section className="follow">
      <h2>{t.follow}</h2>
      <Form action={follow} hideOnSuccess>
        <input type="hidden" name="slug" value={slug} /><input type="hidden" name="lang" value={lang} />
        <div className="trap" aria-hidden="true"><label>{t.trap} <input name="site_web" tabIndex={-1} autoComplete="off" /></label></div>
        <Field label={t.email} name="email" type="email" autoComplete="email" required hint={t.followHint} />
        <Status />
        <Submit className="site-btn" wait={t.wait}>{t.subscribe}</Submit>
      </Form>
    </section>
  );
}
