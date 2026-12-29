import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";

// Modèles à faire relire avant l'ouverture au public.
const L = config.legal;
const PAGES: Record<string, { title: string; sections: [string, string][] }> = {
  mentions: {
    title: "Mentions légales",
    sections: [
      ["Éditeur", `${L.publisher}\n${L.address}\n${L.email}`],
      ["Direction de la publication", L.director],
      ["Hébergeur", L.host],
      ["Contenus des artistes", "Chaque artiste est responsable des œuvres et des textes publiés sur son site. Pour signaler un contenu, utilisez la page « Signaler un contenu »."],
    ],
  },
  conditions: {
    title: "Conditions d'utilisation",
    sections: [
      ["Le service", `${config.name} permet aux artistes visuels de créer et d'héberger un site présentant leurs œuvres.`],
      ["Accès réservé aux adhérents", `Le service est gratuit et réservé aux adhérents de ${config.association} à jour de cotisation. Aucune commission n'est prélevée sur les ventes.`],
      ["Fin de cotisation", "Le site reste en ligne 30 jours après la fin de cotisation, puis il est masqué au public. L'artiste garde l'accès à son espace et le site revient en ligne après le renouvellement."],
      ["Vos œuvres restent les vôtres", `Vous conservez tous vos droits. Vous autorisez ${config.name} à stocker, redimensionner et afficher vos images et vos textes sur votre site et dans les pages Artistes, Œuvres, Agenda et Expositions, y compris dans des expositions collectives en ligne composées par l'association, uniquement pour faire fonctionner le service et tant qu'ils sont en ligne.`],
      ["Ce que vous publiez", "Vous garantissez être l'auteur des œuvres présentées ou disposer des droits nécessaires. Les contenus illégaux, contrefaisants ou haineux sont interdits. Un site qui enfreint ces règles peut être suspendu ; vous pouvez contester cette décision en nous écrivant."],
      ["Ventes", `Les prix affichés sont indiqués par les artistes. Les ventes se concluent directement entre l'artiste et l'acheteur ; ${config.name} n'y participe pas.`],
      ["Certificats d'authenticité", `Les certificats sont établis par les artistes, sous leur seule responsabilité. Ni ${config.name} ni ${config.association} n'expertisent les œuvres. La page de vérification confirme seulement qu'un certificat a été émis depuis le compte de l'artiste, et s'il a été annulé. Elle reste en ligne après la fin de cotisation, tant que l'artiste garde son compte.`],
      ["Fin d'utilisation", "Vous pouvez supprimer votre compte à tout moment depuis votre espace. Vos données sont alors effacées."],
    ],
  },
  confidentialite: {
    title: "Confidentialité",
    sections: [
      ["Données des artistes", "E-mail, mot de passe (enregistré sous forme chiffrée irréversible), contenus du site. Elles servent à fournir le service et sont conservées jusqu'à la suppression du compte."],
      ["Données des adhérents", `Nom, e-mail et date de fin de cotisation, transmis par ${config.association} pour ouvrir et maintenir l'accès au service.`],
      ["Données des visiteurs", "Les messages envoyés depuis un site (nom, e-mail, texte) sont transmis à l'artiste concerné et conservés jusqu'à ce qu'il les supprime. Les signalements sont conservés le temps de leur traitement."],
      ["Cookies", "Un seul cookie, posé à la connexion d'un artiste pour garder sa session ouverte. Aucun traceur publicitaire, aucun cookie de mesure d'audience."],
      ["Mesure des visites", "Nous comptons les pages vues par jour pour chaque site, sans cookie et sans profil. Pour ne pas compter deux fois la même personne, une empreinte de son adresse IP, différente chaque jour, est gardée 24 heures environ."],
      ["Abonnés aux actualités", "L'adresse e-mail des personnes qui suivent un artiste sert uniquement à leur envoyer ses actualités, après confirmation. Chaque message contient un lien de désinscription, qui efface l'adresse. L'artiste voit le nombre d'abonnés, pas leurs adresses."],
      ["Certificats d'authenticité", "L'artiste peut inscrire le nom de l'acquéreur sur un certificat, avec son accord. Ce nom figure sur le PDF et dans l'espace de l'artiste, jamais sur la page publique de vérification."],
      ["Vidéos", "Les vidéos sont lues chez YouTube ou Vimeo. Rien n'est chargé chez eux avant que vous ne lanciez la lecture ; ils appliquent ensuite leurs propres règles."],
      ["Protection contre les abus", "Une empreinte de l'adresse IP est utilisée pour limiter les envois répétés. L'adresse elle-même n'est pas enregistrée par l'application."],
      ["Vos droits", `Vous pouvez accéder à vos données, les corriger, les effacer ou vous opposer à leur traitement en écrivant à l'éditeur (${L.email}), et saisir la CNIL.`],
    ],
  },
};

export const generateStaticParams = () => Object.keys(PAGES).map((page) => ({ page }));

export async function generateMetadata({ params }: PageProps<"/legal/[page]">): Promise<Metadata> {
  return { title: PAGES[(await params).page]?.title };
}

export default async function Page({ params }: PageProps<"/legal/[page]">) {
  const { page } = await params;
  if (!Object.hasOwn(PAGES, page)) notFound();
  const p = PAGES[page];
  return <div className="wrap narrow page"><h1>{p.title}</h1>{p.sections.map(([h, t]) => <section key={h}><h2>{h}</h2><p className="pre">{t}</p></section>)}</div>;
}
