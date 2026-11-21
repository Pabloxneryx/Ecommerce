import type { Product } from "@/lib/products";
import { site } from "@/lib/site";

// Visuels vectoriels de démonstration. Remplacez-les par vos photos produit (voir README).
export function ProductArt({ product, className = "" }: { product: Product; className?: string }) {
  const { kind, from, to, accent } = product.art;
  const id = `g-${product.slug}`;
  return (
    <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={product.name}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.3" cy="0.25" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${id})`} />
      <rect width="400" height="400" fill={`url(#${id}-glow)`} />
      <ellipse cx="200" cy="318" rx="120" ry="14" fill="#000" opacity="0.12" />
      <Shape kind={kind} accent={accent} />
    </svg>
  );
}

function Shape({ kind, accent }: { kind: Product["art"]["kind"]; accent: string }) {
  switch (kind) {
    case "mask":
      return (
        <g>
          <path d="M70 200 Q60 150 120 145 Q170 140 200 165 Q230 140 280 145 Q340 150 330 200 Q320 255 265 255 Q225 255 200 230 Q175 255 135 255 Q80 255 70 200Z" fill={accent} />
          <path d="M70 200 Q60 150 120 145 Q170 140 200 165 Q230 140 280 145 Q340 150 330 200" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" />
          <path d="M70 195 Q30 190 20 210 M330 195 Q370 190 380 210" stroke={accent} strokeWidth="8" fill="none" strokeLinecap="round" opacity="0.7" />
          <circle cx="300" cy="90" r="22" fill={accent} opacity="0.9" />
          <path d="M80 80 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" fill={accent} opacity="0.7" />
        </g>
      );
    case "pillow":
      return (
        <g>
          <path d="M70 150 Q60 120 100 118 L300 118 Q340 120 330 150 L338 260 Q340 292 300 290 L100 290 Q60 292 62 260Z" fill="#fff" opacity="0.92" />
          <path d="M80 140 Q200 170 320 140" stroke={accent} strokeOpacity="0.15" strokeWidth="6" fill="none" />
          <path d="M90 270 Q200 240 310 270" stroke={accent} strokeOpacity="0.12" strokeWidth="6" fill="none" />
          <rect x="70" y="118" width="260" height="172" rx="30" fill="none" stroke={accent} strokeOpacity="0.2" strokeWidth="2" />
        </g>
      );
    case "mist":
      return (
        <g>
          <rect x="160" y="150" width="80" height="160" rx="18" fill="#5b3b24" opacity="0.85" />
          <rect x="172" y="200" width="56" height="60" rx="4" fill={accent} />
          <rect x="182" y="118" width="36" height="34" rx="6" fill="#2b2f55" />
          <rect x="190" y="98" width="20" height="22" rx="4" fill="#2b2f55" />
          <g fill={accent} opacity="0.8">
            <circle cx="245" cy="100" r="5" />
            <circle cx="265" cy="88" r="4" />
            <circle cx="262" cy="110" r="3.5" />
            <circle cx="285" cy="98" r="3" />
            <circle cx="282" cy="76" r="2.5" />
          </g>
          <path d="M100 160 q10 -20 0 -40 q-10 -20 0 -40" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" fill="none" />
        </g>
      );
    case "blanket":
      return (
        <g>
          <path d="M60 140 Q200 110 340 140 L340 290 Q200 270 60 290Z" fill={accent} />
          {[0, 1, 2, 3].map((i) => (
            <path key={`v${i}`} d={`M${116 + i * 56} ${130 - (i % 2) * 3} L${116 + i * 56} ${284 - (i % 2) * 3}`} stroke="#000" strokeOpacity="0.1" strokeWidth="2" />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={`h${i}`} d={`M60 ${180 + i * 38} Q200 ${160 + i * 36} 340 ${180 + i * 38}`} stroke="#000" strokeOpacity="0.1" strokeWidth="2" fill="none" />
          ))}
          <path d="M60 140 Q200 110 340 140" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" fill="none" />
        </g>
      );
    case "diffuser":
      return (
        <g>
          <path d="M130 300 Q120 200 200 180 Q280 200 270 300Z" fill="#fff" opacity="0.95" />
          <rect x="120" y="296" width="160" height="16" rx="6" fill="#a47a52" />
          <ellipse cx="200" cy="182" rx="18" ry="6" fill={accent} opacity="0.6" />
          <path d="M200 175 q-20 -30 0 -55 q20 -25 -5 -55" stroke={accent} strokeOpacity="0.35" strokeWidth="14" fill="none" strokeLinecap="round" />
          <circle cx="200" cy="255" r="22" fill="#f4c98b" opacity="0.7" />
        </g>
      );
    case "lamp":
      return (
        <g>
          <circle cx="200" cy="200" r="110" fill="#fff" opacity="0.18" />
          <circle cx="200" cy="200" r="80" fill="#fff6e6" />
          <circle cx="200" cy="200" r="80" fill="none" stroke={accent} strokeOpacity="0.15" strokeWidth="10" />
          <rect x="130" y="290" width="140" height="22" rx="11" fill={accent} />
          <text x="200" y="306" textAnchor="middle" fontSize="13" fill="#fff" fontFamily="sans-serif" letterSpacing="2">06:30</text>
        </g>
      );
    case "tea":
      return (
        <g>
          <rect x="135" y="130" width="130" height="180" rx="14" fill="#fff" opacity="0.95" />
          <rect x="135" y="130" width="130" height="34" rx="14" fill={accent} />
          <path d="M175 230 q25 -45 50 0 q-25 30 -50 0z" fill="#9fae8a" />
          <path d="M200 205 L200 255" stroke="#6d7d5a" strokeWidth="2" />
          <text x="200" y="285" textAnchor="middle" fontSize="12" fill={accent} fontFamily="serif" letterSpacing="2">NUIT CALME</text>
        </g>
      );
    case "candle":
      return (
        <g>
          <rect x="135" y="170" width="130" height="140" rx="20" fill="#fff" opacity="0.95" />
          <ellipse cx="200" cy="172" rx="65" ry="12" fill="#f6ead7" />
          <path d="M200 120 q16 22 0 44 q-16 -22 0 -44z" fill="#f4a74b" />
          <path d="M200 140 q6 10 0 22 q-6 -12 0 -22z" fill="#fff3c4" />
          <rect x="198" y="160" width="4" height="12" fill="#333" />
          <rect x="155" y="225" width="90" height="40" rx="4" fill={accent} opacity="0.15" />
        </g>
      );
    case "earplugs":
      return (
        <g>
          <ellipse cx="200" cy="270" rx="90" ry="34" fill="#fff" opacity="0.9" />
          {[160, 240].map((x) => (
            <g key={x}>
              <path d={`M${x - 22} 230 Q${x} 150 ${x + 22} 230 Z`} fill={accent} opacity="0.85" />
              <ellipse cx={x} cy="232" rx="24" ry="9" fill={accent} />
            </g>
          ))}
        </g>
      );
    case "set":
      return (
        <g>
          <rect x="70" y="140" width="260" height="170" rx="10" fill={accent} />
          <rect x="70" y="140" width="260" height="40" rx="10" fill="#fff" opacity="0.25" />
          <rect x="190" y="140" width="20" height="170" fill="#c9a46a" />
          <path d="M200 140 q-40 -40 -50 -10 q10 20 50 10 q40 10 50 -10 q-10 -30 -50 10z" fill="#c9a46a" />
          <text x="200" y="250" textAnchor="middle" fontSize="18" fill="#2b2f55" fontFamily="serif" letterSpacing="4">{site.name.toUpperCase()}</text>
        </g>
      );
  }
}
