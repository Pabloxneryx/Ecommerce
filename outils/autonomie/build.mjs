// Intègre archive/*.md dans index.html, qui reste un fichier unique utilisable seul.
// Usage : node build.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const here = new URL(".", import.meta.url);
const html = readFileSync(new URL("index.html", here), "utf8");
const known = new Set([...html.matchAll(/^\s*'?(\w+)'?:\['/gm), ...html.matchAll(/[,{](\w+):\['/g)].map((m) => m[1]));
const ids = new Set();
const data = readdirSync(new URL("archive/", here)).filter((f) => f.endsWith(".md")).sort().map((f) => {
  const [head, ...parts] = readFileSync(new URL("archive/" + f, here), "utf8").trim().split(/^## /m);
  return {
    t: head.replace("# ", "").trim(),
    a: parts.map((p) => {
      const nl = p.indexOf("\n");
      const [id, t] = p.slice(0, nl).split(" | ").map((x) => x.trim());
      const m = p.match(/\nRéf\. : (.+)\s*$/);
      if (!/^[\w-]+$/.test(id) || !t || !m) throw Error(`${f} : article mal formé « ${id} »`);
      if (ids.has(id)) throw Error(`Identifiant en double : ${id}`);
      ids.add(id);
      const r = m[1].split(",").map((x) => x.trim());
      for (const k of r) if (!known.has(k)) throw Error(`${f} : référence inconnue « ${k} »`);
      return { id, t, b: p.slice(nl, m.index).trim(), r };
    }),
  };
});
const json = JSON.stringify(data, null, 0).replace(/</g, "\\u003c").replace(/(\{"t":"[^"]+","a":|\{"id")/g, "\n$1");
const re = /(<script type="application\/json" id="archive-data">)[\s\S]*?(<\/script>)/;
if (!re.test(html)) throw Error("Emplacement de l'archive introuvable");
writeFileSync(new URL("index.html", here), html.replace(re, (_, a, b) => a + json + "\n" + b));
console.log(`${data.length} chapitres, ${ids.size} articles, ${Math.round(json.length / 1024)} Ko`);
