import { site } from "@/lib/site";
import { price } from "@/lib/format";

export function FreeShippingBar({ amount }: { amount: number }) {
  const left = site.freeShippingThreshold - amount;
  const pct = Math.min(100, Math.round((amount / site.freeShippingThreshold) * 100));
  return (
    <div>
      <p className="mb-2 text-sm">
        {left > 0 ? (
          <>Plus que <strong>{price(left)}</strong> pour la livraison offerte</>
        ) : (
          <>🎉 <strong>Livraison offerte</strong> sur votre commande</>
        )}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-sand-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
