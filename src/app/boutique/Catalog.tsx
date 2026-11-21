"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { categories, products, type Category } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";

const sorts = {
  pertinence: "Pertinence",
  "prix-asc": "Prix croissant",
  "prix-desc": "Prix décroissant",
} as const;
type Sort = keyof typeof sorts;

export function Catalog() {
  const params = useSearchParams();
  const router = useRouter();
  const c = params.get("c") as Category | null;
  const sort = (params.get("tri") as Sort) in sorts ? (params.get("tri") as Sort) : "pertinence";
  const current = categories.find((x) => x.slug === c);

  let list = current ? products.filter((p) => p.category === current.slug) : products;
  if (sort === "prix-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (sort === "prix-desc") list = [...list].sort((a, b) => b.price - a.price);

  const go = (next: { c?: string | null; tri?: string }) => {
    const sp = new URLSearchParams(params.toString());
    if ("c" in next) {
      if (next.c) sp.set("c", next.c);
      else sp.delete("c");
    }
    if (next.tri) sp.set("tri", next.tri);
    if (sp.get("tri") === "pertinence") sp.delete("tri");
    router.replace(`/boutique${sp.size ? `?${sp}` : ""}`, { scroll: false });
  };

  return (
    <>
      <div className="mt-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={!current} onClick={() => go({ c: null })}>Tout</Chip>
          {categories.map((cat) => (
            <Chip key={cat.slug} active={current?.slug === cat.slug} onClick={() => go({ c: cat.slug })}>{cat.label}</Chip>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          Trier
          <select value={sort} onChange={(e) => go({ tri: e.target.value })} className="rounded-full border border-line bg-white px-3 py-2 text-ink">
            {Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      {current && <p className="mt-6 text-ink/75">{current.intro}</p>}
      <p className="mt-6 text-sm text-muted">{list.length} produit{list.length > 1 ? "s" : ""}</p>
      <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p, i) => <ProductCard key={p.slug} product={p} priority={i < 3} />)}
      </div>
    </>
  );
}

function Chip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${active ? "bg-night text-sand" : "border border-line bg-white hover:border-night/40"}`}>
      {children}
    </button>
  );
}
