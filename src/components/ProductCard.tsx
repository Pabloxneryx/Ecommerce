import Link from "next/link";
import type { Product } from "@/lib/products";
import { bundleValue } from "@/lib/products";
import { price } from "@/lib/format";
import { ProductArt } from "./ProductArt";
import { QuickAdd } from "./QuickAdd";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const value = bundleValue(product);
  return (
    <article className="group relative flex flex-col">
      <Link href={`/produits/${product.slug}`} className="relative block overflow-hidden rounded-3xl" prefetch={priority}>
        <ProductArt product={product} className="aspect-[4/5] w-full transition duration-500 group-hover:scale-[1.03]" />
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-sand/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-night">{product.badge}</span>
        )}
      </Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-sans text-[15px] font-medium leading-snug">
            <Link href={`/produits/${product.slug}`} className="hover:underline">{product.name}</Link>
          </h3>
          <p className="mt-1 text-sm text-muted">{product.short}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold">{price(product.price)}</p>
          {value && <p className="text-xs text-emerald-700">au lieu de {price(value)} séparément</p>}
        </div>
      </div>
      <QuickAdd slug={product.slug} />
    </article>
  );
}
