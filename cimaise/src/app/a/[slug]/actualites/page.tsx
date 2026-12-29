import type { Metadata } from "next";
import Link from "next/link";
import { EventList } from "@/components/EventList";
import { FollowForm } from "@/components/FollowForm";
import { alternates, getEvents, getPosts, loadSite } from "@/lib/data";
import { formatStamp, ui } from "@/lib/i18n";

type P = PageProps<"/a/[slug]/actualites">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { site, lang } = await loadSite((await params).slug);
  return { title: ui(lang).news, alternates: alternates(site, lang, "/actualites") };
}

export default async function Page({ params }: P) {
  const { site, base, lang } = await loadSite((await params).slug);
  const t = ui(lang);
  const [posts, events] = await Promise.all([getPosts(site.user_id), getEvents(site.user_id)]);
  return (
    <div className="news">
      <h1>{t.news}</h1>
      {!posts.length && !events.length && <p className="site-empty">{t.noNews}</p>}
      {events.length > 0 && <section><h2>{t.coming}</h2><EventList events={events} lang={lang} /></section>}
      {posts.map((p) => (
        <article key={p.id}>
          {p.images[0] && <Link href={`${base}/actualites/${p.id}`} tabIndex={-1} aria-hidden="true"><img src={p.images[0].src} width={p.images[0].width} height={p.images[0].height} alt="" loading="lazy" /></Link>}
          <div>
            <h2><Link href={`${base}/actualites/${p.id}`}>{p.title}</Link></h2>
            <p><small>{formatStamp(p.created_at, lang)}</small></p>
            {p.body && <p>{p.body.length > 280 ? `${p.body.slice(0, 280).replace(/\s+\S*$/, "")}…` : p.body}</p>}
          </div>
        </article>
      ))}
      <FollowForm slug={site.slug} lang={lang} />
    </div>
  );
}
