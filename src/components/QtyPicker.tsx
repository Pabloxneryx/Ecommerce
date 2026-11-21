"use client";

export function QtyPicker({ value, onChange, small }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  const size = small ? "h-8 w-8 text-sm" : "h-12 w-11";
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-white">
      <button type="button" className={`${size} rounded-full hover:bg-sand`} onClick={() => onChange(value - 1)} aria-label="Diminuer la quantité">−</button>
      <span className={`${small ? "w-6 text-sm" : "w-8"} text-center tabular-nums`} aria-live="polite">{value}</span>
      <button type="button" className={`${size} rounded-full hover:bg-sand`} onClick={() => onChange(Math.min(20, value + 1))} aria-label="Augmenter la quantité">+</button>
    </div>
  );
}
