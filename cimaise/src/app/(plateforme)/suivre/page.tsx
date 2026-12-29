import type { Metadata } from "next";
import { confirmFollow, unfollow } from "@/actions/public";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Abonnement", robots: { index: false }, referrer: "no-referrer" };

// Confirmation par bouton : les antivirus de messagerie ouvrent les liens tout seuls.
export default async function Page({ searchParams }: PageProps<"/suivre">) {
  const { jeton, fin, etat } = await searchParams;
  const [f] = typeof jeton === "string" ? await q<{ name: string; confirmed: boolean }>("select s.name, f.confirmed from followers f join sites s on s.user_id = f.user_id where f.token = $1", [jeton]) : [];
  return (
    <div className="wrap narrow page">
      <h1>Abonnement</h1>
      {etat === "confirme" ? <p className="notice ok">C&apos;est fait : vous recevrez les prochaines actualités.</p>
        : etat === "fini" ? <p className="notice ok">Vous êtes désinscrit. Vous ne recevrez plus rien.</p>
        : !f ? <p>Ce lien n&apos;est plus valable, ou vous êtes déjà désinscrit.</p>
        : fin || f.confirmed ? <form action={unfollow}><input type="hidden" name="jeton" value={jeton} /><p>Ne plus recevoir les actualités de {f.name} ?</p><button className="btn">Me désinscrire</button></form>
        : <form action={confirmFollow}><input type="hidden" name="jeton" value={jeton} /><p>Recevoir les actualités de {f.name} par e-mail ?</p><button className="btn">Confirmer mon abonnement</button></form>}
    </div>
  );
}
