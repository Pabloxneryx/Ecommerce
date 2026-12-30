// Génère le site statique muRum : node build.mjs
// Contenu : content/site.json · Styles et scripts : src/ · Résultat : site/
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const D = JSON.parse(readFileSync(join(ici, "content/site.json"), "utf8"));
const URL_SITE = "https://www.murum.fr";
const ANCIENS_MEDIAS = `${URL_SITE}/wp-content/uploads/`; // émissions de radio, trop lourdes pour le dépôt

const e = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nu = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const couper = (s, n = 155) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
const artiste = Object.fromEntries(D.artists.map((a) => [a.slug, a]));
const noms = (l) => l.map((s) => artiste[s].name).join(" et ");

function img(n, alt = "", { grand = false, vite = false, sizes = "(max-width:860px) 100vw, 33vw" } = {}) {
  const [w, h] = D.images[n];
  const ws = Math.min(w, 600, Math.round((800 * w) / h));
  const set = ws < w ? ` srcset="/img/${n}-s.webp ${ws}w, /img/${n}.webp ${w}w" sizes="${grand ? "100vw" : sizes}"` : "";
  return `<img src="/img/${n}.webp"${set} width="${w}" height="${h}" alt="${e(alt)}"${vite ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

const NAV = [["/quest-ce-que-cest-murum/", "Le lieu"], ["/les-artistes/", "Artistes"], ["/in-situ/", "In situ"], ["/expositions-virtuelles/", "Expos 360°"], ["/contact/", "Contact"]];
const RESEAUX = [["Instagram", "https://www.instagram.com/murum.montpellier"], ["Facebook", "https://www.facebook.com/muRum.montpellier"], ["YouTube", "https://www.youtube.com/channel/UC6_2boHHPGWZDFyDTPwWgnw"], ["LinkedIn", "https://www.linkedin.com/company/murum"]];

const pages = [];
function page(chemin, { titre, desc, image = "_atelier", ld, noindex, rubrique = chemin }, corps) {
  let html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(titre)}</title>
<meta name="description" content="${e(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${URL_SITE}${chemin}">`}
<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="muRum">
<meta property="og:title" content="${e(titre)}"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="${URL_SITE}/img/${image}.webp">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#ffffff">
<link rel="icon" href="/assets/icone.png">
<link rel="preload" href="/assets/fonts/anybody-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css">
<script>document.documentElement.classList.add("js")</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="tete boite">
<a href="/" aria-label="muRum, accueil"><span class="logo"></span></a>
<button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Navigation principale"><ul>${NAV.map(([u, t]) => `<li><a href="${u}"${u === rubrique ? ' aria-current="page"' : ""}>${t}</a></li>`).join("")}</ul></nav>
</header>
<main id="contenu">
${corps}
</main>
<footer class="pied boite">
<div class="cols">
<div><span class="logo" role="img" aria-label="muRum"></span><p>5 rue d’Aubeterre, 34090 Montpellier<br>Ouvert du lundi au vendredi, de 10h à 19h.<br>Fermé le week-end, sauf événement.</p></div>
<ul>${NAV.map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join("")}</ul>
<ul>${RESEAUX.map(([t, u]) => `<li><a href="${u}">${t}</a></li>`).join("")}</ul>
<ul><li><a href="tel:+33612030008">06 12 03 00 08</a></li><li><a href="mailto:contact@murum.fr">contact@murum.fr</a></li><li><a href="/presse/">Presse</a></li></ul>
</div>
<p class="bas"><a href="/mentions-legales/">Mentions légales</a><a href="/politique-de-confidentialite/">Politique de confidentialité</a></p>
</footer>
<script src="/assets/site.js" defer></script>
</body>
</html>
`;
  // Liens relatifs : le site fonctionne aussi dans un sous-dossier de préproduction
  if (chemin !== "/404.html") {
    const haut = "../".repeat(chemin.split("/").filter(Boolean).length) || "./";
    html = html.replace(/((?:href|src|data-grand|srcset)=")\/(?!\/)/g, `$1${haut}`).replace(/, \/img\//g, `, ${haut}img/`);
  }
  const f = join(ici, "site", chemin.endsWith("/") ? chemin + "index.html" : chemin);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, html);
  if (!noindex) pages.push(chemin);
}

const brique = (a, { demi = "", i, vite, cartel = true, sizes = "(max-width:860px) 100vw, 34vw" } = {}) =>
  `<a class="brique${demi}" href="/${a.slug}/" data-d="${a.disciplines.join("|")}"${i === undefined ? "" : ` style="--i:${i}"`}>${img(a.cover, cartel ? "" : a.name, { vite, sizes })}${cartel ? `<span class="cartel">${e(a.name)}<small>${e(a.role)}</small></span>` : ""}</a>`;
const vue = (p, sous) => `<a class="vue" href="/${p.slug}/"><div class="cadre">${img(p.cover, "", { sizes: "(max-width:860px) 100vw, 50vw" })}</div><h3>${e(p.title)}</h3><p>${sous}</p></a>`;
const vueVR = (v) => vue(v, `${e(artiste[v.artist].name)}, ${v.date}`);
const vueP = (p) => vue(p, [p.type, noms(p.artists), p.year].filter(Boolean).map(e).join(", "));
const lecteur = (src, titre, couverture, bouton) => `<div class="lecteur">${img(couverture, "", { grand: true, vite: true })}<button class="bouton" data-src="${e(src)}" data-titre="${e(titre)}">${bouton}</button></div>`;
const planche = (l, nom) => l.length ? `<section class="boite" style="padding-bottom:var(--vide)" aria-label="Galerie"><div class="planche">${l.map((n, i) => `<button data-grand="/img/${n}.webp" aria-label="Agrandir l’image ${i + 1} sur ${l.length}">${img(n, `${nom}, image ${i + 1}`, { sizes: "(max-width:860px) 50vw, 33vw" })}</button>`).join("")}</div></section>` : "";
const suite = (l, i, nom) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; return `<nav class="boite" aria-label="Fiches voisines"><div class="suite"><a href="/${a.slug}/">← ${e(nom(a))}</a><a href="/${b.slug}/">${e(nom(b))} →</a></div></nav>`; };

const LIEUX = [
  ["Création", "Une vision transversale de la création artistique, pluridisciplinaire, ouverte à toutes les formes.", ["Beaux-arts", "Arts plastiques", "Street art", "Design", "Typographie", "Illustration", "Bande dessinée", "Photographie", "Vidéo", "3D", "Scénographie", "Sculpture", "Chorégraphie", "Architecture", "Musique", "Écriture", "Gastronomie"]],
  ["Production", "Un espace pluriel dédié à la production artistique.", ["Ateliers d’artiste", "Ateliers partagés", "Espace de coworking créatif", "Atelier de sérigraphie", "Atelier de gravure", "Atelier de fabrication partagé", "Studio photo"]],
  ["Édition", "Une palette étendue de moyens d’expression artistique.", ["Tirage sérigraphie série limitée", "Édition livre série limitée", "Monoprint", "Risographie", "Micro-édition", "Reliure artisanale", "Impression 3D", "Découpe laser", "Labo photo"]],
  ["Échanges", "Un creuset créatif des pratiques artistiques, dynamisé par l’association «\u00a0l’Atelier des Beaux-Arts\u00a0».", ["Collaborations", "Journées d’échanges", "Transmissions thématiques d’expériences", "Ateliers partagés d’artiste", "Appels à projet", "Résidences d’artiste", "Plateforme numérique d’échanges et de partages", "Pôle de compétences", "Collection de monographies d’artistes", "Portraits et témoignages d’artiste (série web documentaire)"]],
  ["Convergences", "Une invitation à la découverte d’œuvres et d’artistes, accessible et conviviale, orientée vers l’émergence d’idées et de perspectives nouvelles.", ["Programmation", "Conférences", "Soirées thématiques autour de la création artistique", "Masterclass", "Chemins d’art", "Site internet et réseaux sociaux", "Séries web documentaires", "Conférences live et diffusion web"]],
  ["Exposition", "Un espace permanent, in situ, consacré à la découverte des œuvres. Et des lieux associés, publics ou privés, éphémères ou pérennes, physiques et numériques, investis pour stimuler l’accès à l’art et irriguer l’itinérance des œuvres.", ["Programmation d’expositions", "Performances d’artistes", "Événements éphémères", "Projections"]],
];
const MAUM = (h) => `<section class="maum">${img("_maum", "Fresques et graffitis sous un pont de Montpellier", { grand: true })}<div><${h}>M·A·U·M</${h}><p>Musée Arts Urbains Montpellier, un projet porté par muRum.</p><a class="bouton" href="https://maum.murum.fr">Découvrir le projet</a></div></section>`;

/* Accueil — quatre rangs, joints décalés */
const R = [["fikas"], ["labaud"], ["asto"], ["jumbo"], ["no-luck", 1], ["mara"], ["l-ay", 1], ["frederic-leria", 1], ["des-3", 1], ["le-rang-dhonneur"], ["nutsy"], ["amandine-jung"], ["kuro-222"], ["graziella-golf"]];
page("/", {
  titre: "muRum | Ateliers d’artistes et sérigraphie à Montpellier",
  desc: "Ateliers d’artistes, sérigraphie, gravure, micro-édition et coworking créatif au 5 rue d’Aubeterre à Montpellier. Expositions, stages et projets street art.",
  ld: { "@context": "https://schema.org", "@type": ["Organization", "LocalBusiness"], name: "muRum", url: URL_SITE + "/", image: URL_SITE + "/img/_atelier.webp", telephone: "+33612030008", email: "contact@murum.fr", address: { "@type": "PostalAddress", streetAddress: "5 rue d’Aubeterre", postalCode: "34090", addressLocality: "Montpellier", addressRegion: "Occitanie", addressCountry: "FR" }, openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "10:00", closes: "19:00" }], sameAs: RESEAUX.map((r) => r[1]) },
}, `<section class="mur facade"><div class="rangs">
<div class="enseigne"><h1>Accélérateur de particules artistiques</h1><p>Ateliers d’artistes, sérigraphie, gravure et expositions dans un ancien garage du quartier des Beaux-Arts, à Montpellier.</p></div>
${R.map(([s, d], i) => brique(artiste[s], { demi: d ? " demi" : "", i: R.length - i, vite: i < 4, cartel: false, sizes: "(max-width:860px) 50vw, 25vw" })).join("\n")}
</div></section>
<section class="section boite manifeste">
<h2>En latin, murum signifie «\u00a0le mur\u00a0».</h2>
<div class="texte"><p>Celui sur lequel se fixe la fresque, le tableau ou la projection. À la fois la finalité de la création et le lieu de rencontre avec son public.</p>
<p>muRum est un ancien atelier de mécanique automobile, aujourd’hui entièrement dédié à l’émergence de talents, à la création artistique et à sa promotion. L’esprit du Bateau-Lavoir, de la Maison Jaune d’Arles et de la Factory d’Andy Warhol s’y invite.</p>
<a class="bouton" href="/quest-ce-que-cest-murum/">Découvrir le lieu</a></div>
</section>
<section class="encre"><figure>${img("_atelier", "Un écran de sérigraphie relevé dans l’atelier", { sizes: "(max-width:860px) 100vw, 50vw" })}</figure>
<div><h2>Produire et éditer sur place</h2><p>Artiste, entreprise, institution, association ou particulier\u00a0: parlons de votre projet.</p>
<div class="listes">${[LIEUX[1], LIEUX[2]].map(([t, , l]) => `<div><h3>${t}</h3><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>
<a class="bouton" href="/contact/">Nous contacter</a></div></section>
<section class="section boite"><div class="titre"><h2>Les expositions à visiter en 360°</h2><a class="bouton clair" href="/expositions-virtuelles/">Voir les ${D.vr.length} expositions</a></div>
<div class="vues">${["poemian-rhapsody-nutsy", "je-de-maux-cynthia-portemer"].map((s) => vueVR(D.vr.find((v) => v.slug === s))).join("")}</div></section>
${MAUM("h2")}
<section class="section boite"><div class="titre"><h2>In situ, l’art essaime sur le territoire</h2><a class="bouton clair" href="/in-situ/">Voir tous les projets</a></div>
<div class="vues">${["camouflage", "il-parait-que-nous-sommes-en-guerre"].map((s) => vueP(D.projects.find((v) => v.slug === s))).join("")}</div></section>`);

/* Artistes */
const ORDRE = ["Street art", "Arts plastiques", "Illustration", "Sculpture", "Musique", "Scène"];
page("/les-artistes/", { titre: "Les artistes | muRum, Montpellier", desc: `Street art, arts plastiques, illustration, sculpture : découvrez les ${D.artists.length} artistes et collectifs qui collaborent avec muRum à Montpellier.`, image: artiste.fikas.cover },
`<div class="boite ouverture"><h1>Les artistes</h1><p class="chapo">Ils sont ${D.artists.length}, artistes et collectifs, à collaborer avec muRum.</p></div>
<div class="boite filtres" role="group" aria-label="Filtrer par discipline" hidden><button data-d="" aria-pressed="true">Tous</button>${ORDRE.map((d) => `<button data-d="${d}" aria-pressed="false">${d}</button>`).join("")}</div>
<section class="mur artistes" style="padding-bottom:var(--vide)" aria-label="Liste des artistes"><div class="rangs">
${D.artists.map((a, i) => brique(a, { vite: i < 3 })).join("\n")}
</div></section>`);

D.artists.forEach((a, i) => {
  const lies = [...D.projects.filter((p) => p.artists.includes(a.slug)).map((p) => [p, p.type]), ...D.vr.filter((v) => v.artist === a.slug).map((v) => [v, "Exposition 360°"])];
  const aside = (a.links.length ? `<ul>${a.links.map(([t, u]) => `<li><a href="${e(u)}">${t}</a></li>`).join("")}</ul>` : "") + (lies.length ? `<div><h2 style="font-size:1.35rem;margin-bottom:.6em">Avec muRum</h2><ul>${lies.map(([p, t]) => `<li><a href="/${p.slug}/">${e(p.title)}</a><br>${t}</li>`).join("")}</ul></div>` : "");
  page(`/${a.slug}/`, { titre: `${a.name}, ${a.role.toLowerCase()} | muRum`, desc: a.body ? couper(nu(a.body)) : `${a.name} (${a.role}, ${a.city}) : découvrez ses œuvres sur le site de muRum, ateliers d’artistes à Montpellier.`, image: a.cover, rubrique: "/les-artistes/" },
  `<div class="boite ouverture"><h1>${e(a.name)}</h1><p class="sous"><span>${e(a.role)}</span><span>${e(a.city)}</span></p></div>
<div class="pleine">${img(a.cover, `Œuvre de ${a.name}`, { grand: true, vite: true })}</div>
${a.body || aside ? `<div class="boite section fiche"><aside>${aside}</aside><div class="texte">${a.body}</div></div>` : '<div style="height:var(--joint)"></div>'}
${planche(a.gallery.filter((g) => g !== a.cover), a.name)}
${suite(D.artists, i, (x) => x.name)}`);
});

/* In situ */
page("/in-situ/", { titre: "In situ, les projets | muRum, Montpellier", desc: "In situ, une démarche artistique pour essaimer l’art sur le territoire : expositions, performances et installations de muRum.", image: "1120725-web" },
`<div class="boite ouverture"><h1>In situ</h1><p class="chapo">Une démarche artistique pour essaimer l’art sur le territoire.</p></div>
<section class="boite" style="padding-bottom:var(--vide)"><div class="vues">${D.projects.map(vueP).join("")}</div></section>
${MAUM("h2")}
<section class="section boite manifeste"><h2>Vous disposez d’un lieu pour exposer, ou pour créer\u00a0?</h2><div class="texte"><p>Entreprise, institution, association ou particulier\u00a0: nous vous présentons notre démarche et les solutions créatives que nous mettons à votre disposition.</p><a class="bouton" href="/contact/">Nous contacter</a></div></section>`);
D.projects.forEach((p, i) => page(`/${p.slug}/`, { titre: `${p.title}${p.artists.length ? ", " + noms(p.artists) : ""} | muRum`, desc: couper(nu(p.body)), image: p.cover, rubrique: "/in-situ/" },
`<div class="boite ouverture"><h1>${e(p.title)}</h1><p class="sous"><span>${p.type}</span>${p.artists.length ? `<span>${p.artists.map((s) => `<a href="/${s}/">${e(artiste[s].name)}</a>`).join(" et ")}</span>` : ""}</p></div>
${p.vimeo ? lecteur(`https://player.vimeo.com/video/${p.vimeo}?autoplay=1&dnt=1`, `Vidéo : ${p.title}`, p.cover, "Lire la vidéo") : `<div class="pleine">${img(p.cover, "", { grand: true, vite: true })}</div>`}
<div class="boite section fiche"><aside><dl>${p.info.map(([t, v]) => `<dt>${t}</dt><dd>${v === "masdeloncle.fr" ? '<a href="http://www.masdeloncle.fr">masdeloncle.fr</a>' : e(v)}</dd>`).join("")}</dl></aside><div class="texte">${p.body}</div></div>
${planche(p.gallery.filter((g) => g !== p.cover), p.title)}
${suite(D.projects, i, (x) => x.title)}`));

/* Expositions 360° */
page("/expositions-virtuelles/", { titre: "Expositions virtuelles 360° | muRum", desc: "Visitez en 360° les expositions de muRum : Labaud, Mahé, Crying Sailor, Ludovic Finck, Cynthia Portemer, Fikas et Nutsy.", image: "_vr" },
`<div class="boite ouverture"><h1>Expositions 360°</h1><p class="chapo">Nées pendant le confinement de 2020 pour garder l’art en partage, ces sept expositions individuelles se visitent toujours, salle par salle, depuis votre écran.</p></div>
<section class="boite" style="padding-bottom:var(--vide)"><div class="vues sept">${D.vr.map(vueVR).join("")}</div></section>`);
D.vr.forEach((v, i) => page(`/${v.slug}/`, { titre: `${v.title}, ${artiste[v.artist].name} : exposition 360° | muRum`, desc: couper("Exposition virtuelle 360°. " + nu(v.body)), image: v.cover, rubrique: "/expositions-virtuelles/" },
`<div class="boite ouverture"><h1>${e(v.title)}</h1><p class="sous"><span><a href="/${v.artist}/">${e(artiste[v.artist].name)}</a></span><span>Exposition virtuelle 360°, ${v.date}</span></p></div>
${lecteur(v.tour, `Visite 360° : ${v.title}`, v.cover, "Entrer dans l’exposition")}
<div class="boite section fiche"><aside><p><a href="/${v.artist}/">Voir la fiche de ${e(artiste[v.artist].name)}</a></p></aside><div class="texte">${v.body}</div></div>
${suite(D.vr, i, (x) => x.title)}`));

/* Le lieu */
page("/quest-ce-que-cest-murum/", { titre: "Qu’est-ce que muRum ? | Ateliers d’artistes à Montpellier", desc: "muRum, « le mur » en latin : un ancien atelier de mécanique du quartier des Beaux-Arts de Montpellier dédié à la création, la production et l’exposition." },
`<div class="boite ouverture"><h1>Un état d’esprit</h1></div>
<section class="encre"><figure>${img("_atelier", "Un écran de sérigraphie relevé dans l’atelier", { vite: true, sizes: "(max-width:860px) 100vw, 50vw" })}</figure><div class="texte">
<p>muRum est un mot latin qui signifie «\u00a0le mur\u00a0» et duquel nous avons imaginé un concept. Symboliquement, celui sur lequel se fixe la fresque, le tableau ou la projection, à la fois finalité de la création artistique et lieu de rencontre avec son public.</p>
<p>Véritable creuset artistique, catalyseur d’énergies, plateforme d’échanges et de rencontres\u00a0: c’est l’esprit du Bateau-Lavoir, de la Maison Jaune d’Arles et de la Factory d’Andy Warhol qui s’invite.</p>
<p>muRum, c’est une vision inspirante de la création artistique, nécessairement pluridisciplinaire, collaborative et connectée, affranchie des frontières esthétiques et culturelles.</p>
<p>Et c’est un lieu d’exception, ancien atelier de mécanique automobile du quartier des Beaux-Arts de Montpellier, aujourd’hui entièrement dédié à l’émergence de talents, à la création artistique et à sa promotion.</p></div></section>
<div class="boite section lieux">${LIEUX.map(([t, d, l]) => `<section><h2>${t}</h2><div><p>${d}</p><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></div></section>`).join("")}</div>`);

/* Contact */
page("/contact/", { titre: "Contact | muRum, 5 rue d’Aubeterre à Montpellier", desc: "Contacter muRum : 5 rue d’Aubeterre, 34090 Montpellier. 06 12 03 00 08, contact@murum.fr. Ouvert du lundi au vendredi de 10h à 19h." },
`<div class="boite ouverture"><h1>Contact</h1><p class="chapo">Une question, un projet, un lieu à proposer\u00a0? Écrivez-nous ou passez à l’atelier.</p></div>
<div class="boite contact" style="padding-bottom:var(--vide)"><div>
<p class="grand">5 rue d’Aubeterre<br>34090 Montpellier</p>
<dl><dt>Horaires</dt><dd>Du lundi au vendredi, de 10h à 19h.<br>Fermé le week-end, sauf événement.</dd>
<dt>Téléphone</dt><dd><a href="tel:+33612030008">06 12 03 00 08</a></dd>
<dt>Renseignements et projets</dt><dd><a href="mailto:contact@murum.fr">contact@murum.fr</a></dd>
<dt>Stages</dt><dd><a href="mailto:stage@murum.fr">stage@murum.fr</a></dd></dl>
<a class="bouton clair" href="https://www.google.com/maps/search/?api=1&amp;query=muRum+5+rue+d%27Aubeterre+34090+Montpellier">Itinéraire</a></div>
<form action="mailto:contact@murum.fr" method="post" enctype="text/plain">
<label>Nom<input name="nom" autocomplete="name" required></label>
<label>Téléphone (facultatif)<input name="tel" type="tel" autocomplete="tel"></label>
<label>Message<textarea name="message" rows="8" required></textarea></label>
<button class="bouton">Préparer l’e-mail</button><p class="note">Votre messagerie s’ouvre avec le message prêt à envoyer.</p></form></div>`);

/* Presse */
const HOTES = { "actu.fr": "Métropolitain", "lemouvement.info": "Le Mouvement", "www.midilibre.fr": "Midi Libre" };
page("/presse/", { titre: "Presse | muRum, Montpellier", desc: "Articles, émissions de radio et interviews consacrés à muRum, à ses artistes et à ses expositions." },
`<div class="boite ouverture"><h1>Presse</h1><p class="chapo">Les articles et les émissions de radio consacrés à muRum.</p></div>
<ul class="boite presse" style="padding-bottom:var(--vide)">${D.press.map((p) => {
  const m = p.title.match(/^(L’Art Vues|M[eé]tropolitain(?: Montpellier)?|My Mag Montpellier|Le Mouvement|La Gazette de Montpellier|Midi Libre|Lokko|Radio Fm Plus|Eko des Garrigues)\s*[:–-]\s*(.+)$/i);
  const src = p.url && HOTES[new URL(p.url).host] || (m ? m[1].replace("Radio Fm", "Radio FM").replace("art Vues", "Art Vues") : p.title);
  const t = m ? m[2] : p.audio ? "Émission de radio" : p.title;
  return `<li><time>${p.date.toLowerCase()}</time><span class="src">${e(src)}</span><div class="quoi">${p.url ? `<a href="${e(p.url)}">${e(t)}</a>` : e(t)}${p.audio ? `<audio controls preload="none" src="${ANCIENS_MEDIAS}${p.audio}"></audio>` : ""}</div></li>`; }).join("")}</ul>`);

/* Pages légales et 404 */
for (const [k, t] of [["mentions-legales", "Mentions légales"], ["politique-de-confidentialite", "Politique de confidentialité"]])
  page(`/${k}/`, { titre: `${t} | muRum`, desc: `${t} du site murum.fr.` }, `<div class="boite ouverture"><h1 style="font-size:clamp(2rem,5vw,4rem)">${t}</h1></div><div class="boite texte" style="box-sizing:content-box;padding-bottom:var(--vide)">${D.legal[k]}</div>`);
page("/404.html", { titre: "Page introuvable | muRum", desc: "Cette page n’existe pas ou plus.", noindex: true }, `<div class="boite section"><h1>Rien sur ce mur</h1><p class="chapo" style="margin:1.2em 0 1.6em">Cette page n’existe pas ou plus.</p><a class="bouton" href="/les-artistes/">Voir les artistes</a></div>`);

copyFileSync(join(ici, "src/style.css"), join(ici, "site/assets/style.css"));
copyFileSync(join(ici, "src/site.js"), join(ici, "site/assets/site.js"));
writeFileSync(join(ici, "site/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${URL_SITE}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(ici, "site/robots.txt"), `User-agent: *\nDisallow:\n\nSitemap: ${URL_SITE}/sitemap.xml\n`);
writeFileSync(join(ici, "site/.htaccess"), `# Hébergement Apache (OVH)
ErrorDocument 404 /404.html
Redirect 301 /boutique/ /contact/
Redirect 301 /print/ /les-artistes/
Redirect 301 /mon-compte/ /
RedirectMatch 301 ^/category/.* /les-artistes/
RedirectMatch 301 ^/sitemap_index\\.xml$ /sitemap.xml
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType image/webp "access plus 6 months"
ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
`);
console.log(`${pages.length} pages générées`);
