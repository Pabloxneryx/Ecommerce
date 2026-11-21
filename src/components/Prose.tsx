export function Prose({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-5xl text-night">{title}</h1>
      {intro && <p className="mt-4 text-lg text-ink/75">{intro}</p>}
      <div className="prose-legal mt-6">{children}</div>
    </article>
  );
}
