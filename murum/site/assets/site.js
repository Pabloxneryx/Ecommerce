const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Menu mobile
const menu = $(".menu"), nav = $(".tete nav");
const ouvrir = (o) => { menu.setAttribute("aria-expanded", o); menu.textContent = o ? "Fermer" : "Menu"; nav.classList.toggle("ouvert", o); };
menu.addEventListener("click", () => ouvrir(menu.getAttribute("aria-expanded") !== "true"));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { ouvrir(false); menu.focus(); } });

// Filtre des artistes : les briques masquées quittent le DOM pour que l'appareillage se reforme
const filtres = $(".filtres");
if (filtres) {
  const mur = $(".artistes .rangs"), briques = $$(".brique", mur);
  filtres.hidden = false;
  const appliquer = (d) => {
    $$("button", filtres).forEach((b) => b.setAttribute("aria-pressed", b.dataset.d === d));
    mur.replaceChildren(...briques.filter((b) => !d || b.dataset.d.split("|").includes(d)));
  };
  filtres.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    appliquer(b.dataset.d);
    history.replaceState(null, "", b.dataset.d ? "#" + encodeURIComponent(b.dataset.d) : location.pathname);
  });
  const h = decodeURIComponent(location.hash.slice(1));
  if ($$("button", filtres).some((b) => b.dataset.d === h)) appliquer(h);
}

// Vidéos et visites 360° : rien n'est chargé chez un tiers avant le clic
$$(".lecteur button").forEach((b) => b.addEventListener("click", () => {
  const f = document.createElement("iframe");
  f.src = b.dataset.src; f.title = b.dataset.titre; f.allow = "autoplay; fullscreen; gyroscope; accelerometer; xr-spatial-tracking"; f.allowFullscreen = true;
  b.parentElement.replaceChildren(f); f.focus();
}));

// Visionneuse
const vues = $$(".planche button");
if (vues.length) {
  const d = document.createElement("dialog");
  d.setAttribute("aria-label", "Œuvres en grand");
  d.innerHTML = '<img alt=""><button class="fermer">Fermer</button><button class="prec">Précédente</button><output></output><button class="suiv">Suivante</button>';
  document.body.append(d);
  let i = 0;
  const voir = (n) => {
    i = (n + vues.length) % vues.length;
    const im = $("img", d); im.src = vues[i].dataset.grand; im.alt = $("img", vues[i]).alt;
    $("output", d).textContent = `${i + 1} / ${vues.length}`;
  };
  vues.forEach((v, n) => v.addEventListener("click", () => { voir(n); d.showModal(); }));
  d.addEventListener("click", (e) => {
    if (e.target.matches(".prec")) voir(i - 1);
    else if (e.target.matches(".suiv")) voir(i + 1);
    else if (!e.target.matches("img")) d.close();
  });
  d.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") voir(i - 1); if (e.key === "ArrowRight") voir(i + 1); });
  d.addEventListener("close", () => vues[i].focus());
}

// Contact : prépare le message dans la messagerie du visiteur
const form = $("form");
if (form) form.addEventListener("submit", (e) => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(form));
  const corps = `${v.message}\n\n${v.nom}${v.tel ? "\n" + v.tel : ""}`;
  location.href = `mailto:contact@murum.fr?subject=${encodeURIComponent("Message de " + v.nom + " depuis murum.fr")}&body=${encodeURIComponent(corps)}`;
});
