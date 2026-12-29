import { savePost } from "@/actions/studio";
import type { Post } from "@/lib/data";
import { formatStamp } from "@/lib/i18n";
import { Field, FieldError, Form, Status, Submit } from "./Form";
import { ImagePicker } from "./ImagePicker";

export function PostForm({ post, followers, mail }: { post?: Post; followers: number; mail: boolean }) {
  return (
    <Form action={savePost} className="two">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <div className="col">
        <Field label="Titre" name="title" required maxLength={160} defaultValue={post?.title} />
        <Field as="textarea" label="Texte" name="body" rows={12} maxLength={10000} defaultValue={post?.body} />
      </div>
      <div className="col">
        <ImagePicker label="Images" max={6} initial={post?.images.map(({ id, width, height }) => ({ id, width, height })) ?? []} hint="Jusqu'à 6 images. Facultatif." />
        <Field label="Vidéo (facultatif)" name="video_url" maxLength={300} defaultValue={post?.video_url} placeholder="Lien YouTube ou Vimeo" />
        <label className="check"><input type="checkbox" name="visible" defaultChecked={post?.visible ?? true} /> Montrer sur mon site</label>
        {post?.sent_at ? <p>Envoyée aux abonnés le {formatStamp(post.sent_at)}.</p>
          : mail && followers > 0 && <div><label className="check"><input type="checkbox" name="notify" /> <span>Envoyer par e-mail à mes {followers} abonné{followers > 1 ? "s" : ""}. Une seule fois, à l&apos;enregistrement.</span></label><FieldError name="notify" /></div>}
        <Status />
        <Submit>{post ? "Enregistrer" : "Publier"}</Submit>
      </div>
    </Form>
  );
}
