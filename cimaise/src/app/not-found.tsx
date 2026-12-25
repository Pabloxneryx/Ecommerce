import { config } from "@/lib/config";

export default function NotFound() {
  return (
    <main className="wrap center">
      <h1>Rien n&apos;est accroché ici</h1>
      <p>Cette page n&apos;existe pas, ou son auteur ne l&apos;a pas mise en ligne.</p>
      <a className="btn" href={config.url}>Aller à l&apos;accueil</a>
    </main>
  );
}
