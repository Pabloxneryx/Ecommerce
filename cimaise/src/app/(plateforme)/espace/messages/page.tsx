import type { Metadata } from "next";
import Link from "next/link";
import { deleteMessage, toggleRead } from "@/actions/studio";
import { ConfirmButton } from "@/components/ConfirmButton";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { formatDate } from "@/lib/options";

export const metadata: Metadata = { title: "Messages" };

type M = { id: number; name: string; email: string; body: string; read: boolean; created_at: Date; artwork_id: number | null; title: string | null };

export default async function Page() {
  const user = await requireUser();
  const messages = await q<M>("select m.*, w.title from messages m left join artworks w on w.id = m.artwork_id where m.user_id = $1 order by m.created_at desc limit 200", [user.id]);
  return (
    <>
      <h1>Messages</h1>
      {!messages.length && <p className="empty">Aucun message pour l&apos;instant. Ils arrivent ici dès qu&apos;un visiteur vous écrit depuis votre site.</p>}
      <ul className="rows">
        {messages.map((m) => (
          <li key={m.id} className={m.read ? "" : "unread"}>
            <div className="grow">
              <strong>{m.name}</strong> <small>{formatDate(m.created_at)}{!m.read && ", non lu"}</small>
              {m.artwork_id && <p>À propos de <Link href={`/espace/oeuvres/${m.artwork_id}`}>{m.title}</Link></p>}
              <p className="pre">{m.body}</p>
              <p className="acts">
                <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(m.title ? `« ${m.title} »` : "Votre message")}`}>Répondre à {m.email}</a>
              </p>
            </div>
            <form action={toggleRead}><input type="hidden" name="id" value={m.id} /><button className="link">{m.read ? "Marquer non lu" : "Marquer lu"}</button></form>
            <form action={deleteMessage}><input type="hidden" name="id" value={m.id} /><ConfirmButton message={`Supprimer le message de ${m.name} ?`}>Supprimer</ConfirmButton></form>
          </li>
        ))}
      </ul>
    </>
  );
}
