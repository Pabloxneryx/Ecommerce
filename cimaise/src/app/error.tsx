"use client";

export default function ErrorPage() {
  return (
    <main className="wrap center">
      <h1>La page n&apos;a pas pu s&apos;afficher</h1>
      <p>Le problème vient de notre côté. Rechargez la page dans un instant.</p>
      <button className="btn" onClick={() => location.reload()}>Recharger</button>
    </main>
  );
}
