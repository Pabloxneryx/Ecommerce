import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-5 py-28">
      <h1 className="text-4xl">Cette page n&apos;existe pas</h1>
      <p className="mt-4 leading-relaxed">L&apos;exposition a peut-être été fermée, ou l&apos;adresse a changé.</p>
      <Link href="/musee" className="m-btn mt-8">Voir les expositions</Link>
    </div>
  );
}
