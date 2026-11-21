import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-28 text-center">
      <p className="font-display text-7xl text-gold">404</p>
      <h1 className="mt-4 text-3xl text-night">Cette page s&apos;est endormie.</h1>
      <Link href="/boutique" className="btn-primary mt-8">Retour à la boutique</Link>
    </div>
  );
}
