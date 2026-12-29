import Link from "next/link";
import { ArtistCard } from "@/components/ArtistCard";
import { LookDemo } from "@/components/LookDemo";
import { config } from "@/lib/config";
import { exploreArtists } from "@/lib/data";
import { demoWorks } from "@/lib/demo";
import { formatSize } from "@/lib/options";
import { THEMES } from "@/lib/themes";

const FAQ: [string, string][] = [
  ["Qui peut créer un site ?", `Les adhérents de ${config.association} à jour de cotisation. L'association vous envoie une invitation personnelle, qui sert à ouvrir votre compte.`],
  ["Combien ça coûte ?", "Rien de plus que votre cotisation : le site est gratuit pour les adhérents, sans carte bancaire et sans commission sur vos ventes."],
  ["Que devient mon site si ma cotisation se termine ?", "Il reste en ligne 30 jours, le temps de renouveler. Ensuite il est masqué au public, mais rien n'est effacé : il revient dès que l'association enregistre votre renouvellement."],
  ["Est-ce que je garde mes droits ?", "Oui. Vous restez propriétaire de vos œuvres et de vos images. Vous nous autorisez seulement à les afficher sur votre site et dans les pages Artistes, Œuvres et Expositions, tant qu'elles sont en ligne."],
  ["Faut-il savoir faire un site ?", "Non. Vous remplissez une fiche par œuvre et vous choisissez un thème, que vous pouvez ensuite ajuster. L'aperçu se met à jour pendant que vous réglez."],
  ["Puis-je vendre mes œuvres ?", "Vous pouvez afficher un prix et un état : disponible, réservée, vendue ou hors vente. Les personnes intéressées vous écrivent depuis la fiche, et la vente se conclut directement entre vous."],
  ["Quelles images envoyer ?", "Des photos JPEG ou PNG, même lourdes : elles sont réduites à 2000 pixels avant l'envoi, et leurs données de localisation sont retirées."],
  ["Et si je veux partir ?", "Vous mettez votre site hors ligne en un clic. La suppression du compte efface vos œuvres, vos images et vos messages."],
];

export default async function Home() {
  const { artists } = await exploreArtists({ q: "", discipline: "", page: 1, size: 3 });
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-text">
            <h1>Vos œuvres méritent un mur à elles</h1>
            <p>{config.name} héberge les sites des artistes de {config.association} : peintres, photographes, sculpteurs, graveurs. Accrochez vos œuvres, choisissez la couleur du mur, ouvrez au public.</p>
            <p className="actions"><Link href="/inscription" className="btn">Créer mon site</Link><Link href="/oeuvres" className="btn ghost">Voir les œuvres</Link></p>
            <p className="free">Gratuit pour les adhérents de {config.association}.{config.joinUrl && <> <a href={config.joinUrl}>Découvrir l&apos;association</a></>}</p>
          </div>
          <div className="hang">
            {demoWorks.slice(0, 3).map((w) => (
              <figure key={w.id}>
                <img src={w.images[0].src} width={w.images[0].width} height={w.images[0].height} alt="" />
                <figcaption><strong>{w.title}</strong><br />{w.technique}<br />{formatSize(w)}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap band">
        <h2>Essayez les thèmes</h2>
        <p className="lead">{THEMES.length} thèmes pour les mêmes œuvres, et chacun se règle à votre goût. Ce sont ceux de votre futur site ; Camille Aubrac et ses œuvres sont fictives.</p>
        <LookDemo />
      </section>

      <section className="wrap band">
        <h2>Tout ce qu&apos;un site d&apos;artiste doit savoir faire</h2>
        <dl className="can">
          <div><dt>Une fiche complète par œuvre</dt><dd>Technique, dimensions, année, série, prix, état et jusqu&apos;à huit vues de détail.</dd></div>
          <div><dt>Une adresse à votre nom</dt><dd>Courte, facile à écrire sur un cartel ou une carte de visite.</dd></div>
          <div><dt>Votre démarche et votre parcours</dt><dd>Biographie, texte de démarche et liste d&apos;expositions, classée par année.</dd></div>
          <div><dt>Les demandes au même endroit</dt><dd>Chaque message arrive avec l&apos;œuvre concernée. Votre e-mail reste caché.</dd></div>
          <div><dt>Actualités et agenda</dt><dd>La vie de l&apos;atelier sur votre site, et vos dates dans l&apos;agenda commun. Les visiteurs peuvent vous suivre par e-mail.</dd></div>
          <div><dt>Cartels et portfolio à imprimer</dt><dd>Une étiquette par œuvre avec son QR code, et un dossier d&apos;artiste en PDF.</dd></div>
          <div><dt>Certificats d&apos;authenticité</dt><dd>Un PDF à signer pour chaque œuvre vendue, avec un QR code qui permet de le vérifier.</dd></div>
          <div><dt>Français et anglais</dt><dd>Une seconde version de votre site pour les galeries et collectionneurs étrangers.</dd></div>
          <div><dt>Une place dans la galerie commune</dt><dd>Vos œuvres publiées apparaissent dans les pages Artistes et Œuvres, et peuvent rejoindre une exposition collective.</dd></div>
          <div><dt>Un brouillon tant qu&apos;il le faut</dt><dd>Personne ne voit votre site avant que vous ne le mettiez en ligne.</dd></div>
        </dl>
      </section>

      {artists.length > 0 && (
        <section className="wrap band">
          <div className="head"><h2>Derniers artistes arrivés</h2><Link href="/artistes">Tous les artistes</Link></div>
          <div className="artists">{artists.map((a) => <ArtistCard key={a.slug} a={a} />)}</div>
        </section>
      )}

      <section className="wrap band split">
        <h2>Questions fréquentes</h2>
        <div>{FAQ.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="final">
        <div className="wrap"><h2>Le mur est libre</h2><Link href="/inscription" className="btn">Créer mon site</Link></div>
      </section>
    </>
  );
}
