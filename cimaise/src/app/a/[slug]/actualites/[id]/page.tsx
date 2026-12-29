import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Video } from "@/components/Video";
import { alternates, getPosts, loadSite } from "@/lib/data";
import { formatStamp, ui } from "@/lib/i18n";

type P = PageProps<"/a/[slug]/actualites/[id]">;

async function load(params: P["params"]) {
  const { slug, id } = await params;
  const ctx = await loadSite(slug);
  const post = (await getPosts(ctx.site.user_id)).find((p) => p.id === Number(id)) ?? notFound();
  return { ...ctx, post };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { site, lang, post } = await load(params);
  return {
    title: post.title, description: post.body.slice(0, 200) || undefined, alternates: alternates(site, lang, `/actualites/${post.id}`),
    openGraph: { title: post.title, siteName: site.name, type: "article", images: post.images.slice(0, 1).map((m) => ({ url: m.large, width: m.width, height: m.height })) },
  };
}

export default async function Page({ params }: P) {
  const { base, lang, post } = await load(params);
  return (
    <article className="post">
      <h1>{post.title}</h1>
      <p><small>{formatStamp(post.created_at, lang)}</small></p>
      {post.body && <p className="pre">{post.body}</p>}
      {post.video_url && <Video url={post.video_url} title={post.title} lang={lang} />}
      {post.images.map((m) => <img key={m.id} src={m.large} width={m.width} height={m.height} alt="" loading="lazy" />)}
      <p><Link href={`${base}/actualites`}>← {ui(lang).allNews}</Link></p>
    </article>
  );
}
