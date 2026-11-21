export function Faq({ items }: { items: [string, string][] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map(([q, a]) => (
        <details key={q} className="group py-5">
          <summary className="flex cursor-pointer items-center justify-between gap-4 text-left font-medium">
            {q}
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 leading-relaxed text-ink/75">{a}</p>
        </details>
      ))}
    </div>
  );
}

export function faqJsonLd(items: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}
