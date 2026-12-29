// Crée trois artistes fictifs, en ligne, pour essayer la plateforme. À ne pas lancer sur la base de production.
// Le mot de passe des comptes vient de DEMO_PASSWORD, sinon il est tiré au hasard et affiché.
import crypto from "node:crypto";
import { readFile } from "node:fs/promises";
import { connect } from "./client.mjs";

const password = process.env.DEMO_PASSWORD || crypto.randomBytes(9).toString("base64url");
const salt = crypto.randomBytes(16);
const hash = `${salt.toString("hex")}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;

const note = "Artiste fictive créée pour la démonstration.";
const artists = [
  {
    site: { slug: "ines-valmorel", name: "Inès Valmorel", discipline: "Peinture", city: "Sète", tagline: "Peintures à l'huile, entre l'étang et la mer.", layout: "accrochage", palette: "platre", font: "syne",
      bio: `Inès Valmorel peint à Sète, dans un ancien atelier de voilerie.\n\n${note}`, statement: "Je pars de croquis faits dehors, puis je travaille de mémoire. Il ne reste que les grandes masses et l'heure qu'il était." },
    works: [
      ["ines-1", 1280, 1600, "Marée basse", "2025", "Huile sur toile", 100, 80, "Littoral", 180000, "disponible", "Peinte en trois séances, à partir d'un carnet tenu sur la plage de la Corniche."],
      ["ines-2", 1600, 1280, "Midi, volets clos", "2024", "Huile sur toile", 80, 100, "Façades", 160000, "reservee", ""],
      ["ines-3", 1280, 1600, "La lampe", "2024", "Huile sur toile", 50, 40, "Façades", 75000, "disponible", ""],
      ["ines-4", 1600, 1200, "Colline au soleil rouge", "2023", "Huile sur bois", 60, 80, "Littoral", null, "vendue", ""],
    ],
    shows: [[2025, "Heures pleines", "Galerie du Quai", "Sète", "personnelle"], [2023, "Paysages du Sud", "Espace des Halles", "Montpellier", "collective"]],
  },
  {
    site: { slug: "tomas-keriven", name: "Tomas Keriven", discipline: "Gravure et estampe", city: "Douarnenez", tagline: "Eaux-fortes et relevés imaginaires.", layout: "cartel", palette: "blanc", font: "garamond", cadre: "noir",
      bio: "Tomas Keriven grave et tire ses planches à Douarnenez.\n\nArtiste fictif créé pour la démonstration.", statement: "Chaque planche est la carte d'un lieu où je ne suis pas allé." },
    works: [
      ["tomas-1", 1600, 1200, "Relevé nº 4", "2024", "Eau-forte, 30 exemplaires", 30, 40, "Relevés", 24000, "disponible", ""],
      ["tomas-2", 1600, 1200, "Houle de nord-ouest", "2025", "Eau-forte, 20 exemplaires", 30, 40, "", 26000, "disponible", ""],
      ["tomas-3", 1200, 1600, "Relevé nº 7", "2024", "Eau-forte, 30 exemplaires", 40, 30, "Relevés", 24000, "disponible", ""],
      ["tomas-4", 1600, 1600, "Trois sommets", "2023", "Pointe sèche", 25, 25, "", null, "hors-vente", ""],
    ],
    shows: [[2024, "Papiers d'hiver", "Maison de l'estampe", "Quimper", "collective"]],
  },
  {
    site: { slug: "maud-estephe", name: "Maud Estèphe", discipline: "Collage", city: "Lyon", tagline: "Papiers peints à la gouache, découpés, posés.", layout: "mosaique", palette: "outremer", font: "grotesque",
      bio: `Maud Estèphe découpe, assemble et recommence, à Lyon.\n\n${note}`, statement: "Je peins mes papiers avant de les découper. La couleur vient d'abord, la forme suit les ciseaux." },
    works: [
      ["maud-1", 1200, 1600, "Jardin de poche", "2025", "Papiers découpés", 40, 30, "", null, "vendue", ""],
      ["maud-2", 1600, 1600, "Conversation", "2025", "Papiers découpés", 50, 50, "", 65000, "disponible", ""],
      ["maud-3", 1600, 1200, "Deux ponts", "2024", "Papiers découpés", 30, 40, "", 48000, "disponible", ""],
      ["maud-4", 1200, 1600, "Fleur unique", "2024", "Papiers découpés", 40, 30, "", 48000, "disponible", ""],
    ],
    shows: [[2025, "Ciseaux", "Atelier 12", "Lyon", "personnelle"]],
  },
];

const file = (name) => readFile(new URL(`../public/demo/${name}.jpg`, import.meta.url));
const db = await connect();
for (const { site: s, works, shows } of artists) {
  await db.query("begin");
  const { rows: [u] } = await db.query("insert into users (email, password_hash) values ($1, $2) on conflict do nothing returning id", [`${s.slug}@demo.invalid`, hash]);
  if (!u) { await db.query("rollback"); console.log(`${s.name} existe déjà.`); continue; }
  await db.query("insert into sites (user_id, slug, name, discipline, city, tagline, layout, palette, font, bio, statement, cadre, entete, published) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true)",
    [u.id, s.slug, s.name, s.discipline, s.city, s.tagline, s.layout, s.palette, s.font, s.bio, s.statement, s.cadre ?? "ombre", s.entete ?? "ligne"]);
  await db.query("insert into members (name, email, paid_until, code, user_id) values ($1, $2, current_date + 365, $3, $4) on conflict (email) do update set user_id = excluded.user_id", [s.name, `${s.slug}@demo.invalid`, crypto.randomBytes(12).toString("base64url"), u.id]);
  for (const [i, [img, w, h, ...v]] of works.entries()) {
    const { rows: [a] } = await db.query("insert into artworks (user_id, position, title, year, technique, height, width, series, price_cents, status, description) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id", [u.id, i + 1, ...v]);
    await db.query("insert into images (user_id, artwork_id, position, width, height, large, medium) values ($1,$2,1,$3,$4,$5,$6)", [u.id, a.id, w, h, await file(`${img}-l`), await file(`${img}-m`)]);
  }
  for (const e of shows) await db.query("insert into exhibitions (user_id, year, title, venue, city, kind) values ($1,$2,$3,$4,$5,$6)", [u.id, ...e]);
  await db.query("commit");
  console.log(`${s.name} : ${s.slug}@demo.invalid / ${password}`);
}
await db.end();
