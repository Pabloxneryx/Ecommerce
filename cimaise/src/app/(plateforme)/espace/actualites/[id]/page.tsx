import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deletePost } from "@/actions/studio";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PostForm } from "@/components/PostForm";
import { requireUser } from "@/lib/auth";
import { getPosts } from "@/lib/data";
import { q } from "@/lib/db";
import { mailWorks } from "@/lib/mail";

export const metadata: Metadata = { title: "Actualité" };

export default async function Page({ params, searchParams }: PageProps<"/espace/actualites/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const post = id === "nouvelle" ? undefined : ((await getPosts(user.id, true)).find((p) => p.id === Number(id)) ?? notFound());
  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from followers where user_id = $1 and confirmed", [user.id]);
  return (
    <>
      <h1>{post?.title ?? "Nouvelle actualité"}</h1>
      {(await searchParams).envoi === "echec" && <p className="notice bad">L&apos;actualité est enregistrée, mais l&apos;e-mail aux abonnés n&apos;est pas parti. Cochez la case et enregistrez pour réessayer.</p>}
      <PostForm key={post?.id ?? "nouvelle"} post={post} followers={n} mail={mailWorks} />
      {post && <form action={deletePost} className="danger-zone"><input type="hidden" name="id" value={post.id} /><ConfirmButton message={`Supprimer « ${post.title} » ?`}>Supprimer cette actualité</ConfirmButton></form>}
    </>
  );
}
