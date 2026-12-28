// Mobilier à contourner. Coordonnées au sol, marge de passage comprise.
export type Solid = { x0: number; x1: number; z0: number; z1: number };
type Pt = { x: number; z: number };

const inside = (b: Solid, p: Pt) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;

/** Vrai si le segment traverse l'intérieur du rectangle. */
export function crosses(b: Solid, a: Pt, c: Pt) {
  let [t0, t1] = [0, 1];
  for (const [p, d, lo, hi] of [[a.x, c.x - a.x, b.x0, b.x1], [a.z, c.z - a.z, b.z0, b.z1]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
    const [u, v] = [(lo - p) / d, (hi - p) / d];
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
  }
  return t1 - t0 > 1e-6;
}

/** Repousse un point hors du mobilier, vers le bord le plus proche. */
export function pushOut(solids: Solid[], p: Pt): Pt {
  const b = solids.find((s) => inside(s, p));
  if (!b) return p;
  const sides = [{ x: b.x0, z: p.z }, { x: b.x1, z: p.z }, { x: p.x, z: b.z0 }, { x: p.x, z: b.z1 }];
  const far = (q: Pt) => Math.hypot(q.x - p.x, q.z - p.z);
  return sides.reduce((m, q) => (far(q) < far(m) ? q : m));
}

/** Points de passage pour aller de a à c (compris) en contournant chaque meuble par le plus court. */
export function detour(solids: Solid[], a: Pt, c: Pt, passes = 3): Pt[] {
  const near = [...solids].sort((s, t) => Math.hypot((s.x0 + s.x1) / 2 - a.x, (s.z0 + s.z1) / 2 - a.z) - Math.hypot((t.x0 + t.x1) / 2 - a.x, (t.z0 + t.z1) / 2 - a.z));
  const out: Pt[] = [];
  let from = a;
  for (const b of near) {
    if (inside(b, from) || inside(b, c) || !crosses(b, from, c)) continue;
    const k = [{ x: b.x0, z: b.z0 }, { x: b.x1, z: b.z0 }, { x: b.x1, z: b.z1 }, { x: b.x0, z: b.z1 }];
    let best: Pt[] | null = null;
    let least = Infinity;
    for (const way of [...k.map((p) => [p]), ...k.flatMap((p, i) => [[p, k[(i + 1) % 4]], [p, k[(i + 3) % 4]]])]) {
      const all = [from, ...way, c];
      if (all.some((p, i) => i > 0 && crosses(b, all[i - 1], p))) continue;
      const len = all.reduce((n, p, i) => (i ? n + Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) : 0), 0);
      if (len < least) [best, least] = [way, len];
    }
    if (best) { out.push(...best); from = best[best.length - 1]; }
  }
  if (!out.length) return [c];
  // Le détour d'un meuble peut en rencontrer un autre : on vérifie chaque tronçon.
  const way = [a, ...out, c];
  return passes > 1 ? way.slice(1).flatMap((p, i) => detour(solids, way[i], p, passes - 1)) : way.slice(1);
}
