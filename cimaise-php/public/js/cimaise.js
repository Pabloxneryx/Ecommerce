// Aucune dépendance, aucun HTML fabriqué : seulement des éléments et des textes, comme l'exige la politique de sécurité.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
function make(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids) if (k != null) e.append(k);
  return e;
}
const csrf = () => $('input[name="_c"]')?.value ?? "";

// Confirmation, double envoi ---------------------------------------------------------------------------------------
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-confirm]");
  if (b && !confirm(b.dataset.confirm)) e.preventDefault();
});
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (f.method !== "post" || e.defaultPrevented) return;
  if (f.dataset.sent) return e.preventDefault();
  f.dataset.sent = "1";
  const b = e.submitter;
  if (b?.dataset.wait) { b.dataset.label = b.textContent; b.textContent = b.dataset.wait; }
});
// Retour en arrière : le formulaire redevient utilisable.
addEventListener("pageshow", () => $$("form[data-sent]").forEach((f) => {
  delete f.dataset.sent;
  $$("[data-label]", f).forEach((b) => { b.textContent = b.dataset.label; });
}));

$$("[data-copier]").forEach((b) => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.dataset.copier); b.textContent = "Lien copié"; }
  catch { prompt("Copiez ce lien :", b.dataset.copier); }
}));
$$("[data-imprimer]").forEach((b) => b.addEventListener("click", () => print()));
$$("[data-tout]").forEach((c) => c.addEventListener("change", () => $$(`input[name="${c.dataset.tout}"]`).forEach((x) => { x.checked = c.checked; })));
$$("select[data-auto]").forEach((s) => s.addEventListener("change", () => s.form.requestSubmit()));

// Adresse du site ----------------------------------------------------------------------------------------------------
const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 40);
$$("[data-adresse]").forEach((i) => {
  const hint = document.getElementById(`${i.id}-aide`);
  const show = () => {
    if (!hint || hint.classList.contains("err")) return;
    const old = i.dataset.avant;
    hint.textContent = i.dataset.adresse.replace("*", i.value || "votre-nom") + (old && i.value !== old ? ". L'ancienne adresse renverra vers la nouvelle." : "");
  };
  i.addEventListener("input", () => { i.dataset.touche = "1"; i.value = i.value.toLowerCase(); show(); });
  const name = i.form?.matches("[data-inscription]") && $('[name="name"]', i.form);
  if (name) name.addEventListener("input", () => { if (!i.dataset.touche) { i.value = slugify(name.value); show(); } });
  if (i.value) i.dataset.touche = "1";
});

// Thèmes et aperçu -----------------------------------------------------------------------------------------------------
$$("[data-look]").filter((r) => $("[data-themes]", r)).forEach((root) => {
  const prefix = $("[data-themes]", root).dataset.themes;
  const keys = ["layout", "palette", "font", "cadre", "entete"];
  const site = $(".preview .site", root);
  const radio = (k) => $(`input[name="${prefix}${k}"]:checked`, root);
  const radios = keys.map((k) => $$(`input[name="${prefix}${k}"]`, root)).flat();
  function apply() {
    const look = Object.fromEntries(keys.map((k) => [k, radio(k)?.value]));
    const wall = radio("palette");
    site.className = `site font-${look.font} cadre-${look.cadre} tete-${look.entete}`;
    site.style.setProperty("--bg", wall.dataset.bg);
    site.style.setProperty("--ink", wall.dataset.ink);
    $(".works", site).className = `works works-${look.layout}`;
    $("[data-wall]", root).textContent = wall.dataset.label;
    const now = keys.map((k) => look[k]).join(",");
    $$(".theme", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === now)));
  }
  radios.forEach((r) => r.addEventListener("change", apply));
  $$(".theme", root).forEach((b) => b.addEventListener("click", () => {
    b.dataset.look.split(",").forEach((v, i) => { $(`input[name="${prefix}${keys[i]}"][value="${v}"]`, root).checked = true; });
    apply();
  }));
  const text = (k) => $(`[data-apercu="${k}"]`, root)?.value ?? "";
  $$("[data-apercu]", root).forEach((i) => i.addEventListener("input", () => {
    $(".site-name", site).textContent = text("name");
    $(".site-intro", site).textContent = text("tagline") || [text("discipline"), text("city")].filter(Boolean).join(", ");
  }));
});

// Envoi d'images ---------------------------------------------------------------------------------------------------------
async function toJpeg(bmp, max, quality) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = make("canvas", { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) });
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("L'image n'a pas pu être préparée."))), "image/jpeg", quality));
}
// Le réencodage retire aussi les métadonnées de la photo, dont la position GPS.
async function upload(file) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error(`« ${file.name} » n'a pas pu être lue. Essayez en JPEG ou en PNG.`); });
  let large = await toJpeg(bmp, 2000, 0.9);
  if (large.size > 4_000_000) large = await toJpeg(bmp, 2000, 0.72);
  const f = new FormData();
  f.append("large", large, "l.jpg");
  f.append("medium", await toJpeg(bmp, 800, 0.84), "m.jpg");
  bmp.close();
  const r = await fetch("/images", { method: "POST", body: f, headers: { "X-CSRF": csrf() } }).catch(() => { throw new Error("Connexion interrompue. Réessayez."); });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? "L'envoi a échoué. Réessayez.");
  return data.id;
}
$$("[data-images]").forEach((box) => {
  const max = Number(box.dataset.images);
  const hidden = $('[name="images"]', box), list = $(".thumbs", box), drop = $(".drop", box), input = $('[type="file"]', box), label = $("strong", drop), err = $("[data-error]", box);
  let ids = hidden.value ? hidden.value.split(",") : [];
  let busy = 0;
  function draw() {
    hidden.value = ids.join(",");
    list.replaceChildren(...ids.map((id, i) => {
      const div = make("div");
      const button = (text, act) => { const b = make("button", { type: "button", className: "link", textContent: text }); b.addEventListener("click", act); return b; };
      if (max > 1 && i > 0) div.append(button("Mettre en premier", () => { ids = [id, ...ids.filter((x) => x !== id)]; draw(); }));
      if (max > 1 && i === 0 && ids.length > 1) div.append(make("span", { textContent: "Principale" }));
      div.append(button("Retirer", () => { ids = ids.filter((x) => x !== id); draw(); }));
      return make("li", {}, make("img", { src: `/i/${id}/m`, alt: `Image ${i + 1}` }), div);
    }));
    drop.hidden = max > 1 && ids.length >= max;
    label.textContent = busy ? "Envoi en cours…" : ids.length && max === 1 ? "Changer l'image" : "Choisir ou déposer une image";
  }
  const say = (t) => err.replaceChildren(...(t ? [make("small", { className: "err", textContent: t })] : []));
  async function add(files) {
    const all = [...(files ?? [])].filter((f) => f.type.startsWith("image/") || /\.(hei[cf])$/i.test(f.name));
    const room = max === 1 ? 1 : max - ids.length - busy;
    say(all.length > room ? `${max} image${max > 1 ? "s" : ""} au maximum.` : "");
    // Empêche d'enregistrer le formulaire tant qu'un envoi est en cours.
    input.setCustomValidity("Patientez : l'image est en cours d'envoi.");
    for (const file of all.slice(0, Math.max(0, room))) {
      busy++; draw();
      try { const id = await upload(file); ids = max === 1 ? [id] : [...ids, id]; } catch (e) { say(e.message); }
      busy--; draw();
    }
    input.value = "";
    input.setCustomValidity("");
  }
  input.addEventListener("change", () => add(input.files));
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); add(e.dataTransfer.files); });
  draw();
});

// Composition d'une exposition ---------------------------------------------------------------------------------------------
$$("[data-chooser]").forEach((box) => {
  const all = JSON.parse($("script", box).textContent);
  const byId = new Map(all.map((w) => [w.id, w]));
  const hidden = $('[name="works"]', box), chosen = $("ol", box), found = $("ul", box), find = $('[type="search"]', box), count = $("[data-count]", box), none = $("[data-none]", box), more = $("[data-more]", box);
  let ids = hidden.value.split(",").map(Number).filter((id) => byId.has(id));
  const button = (text, act, o = {}) => { const b = make("button", { type: "button", textContent: text, ...o }); if (o.label) b.setAttribute("aria-label", o.label); b.addEventListener("click", act); return b; };
  const pic = (w) => (w.src ? make("img", { src: w.src, alt: "", loading: "lazy" }) : null);
  function draw() {
    hidden.value = ids.join(",");
    count.textContent = ids.length;
    none.hidden = ids.length > 0;
    const move = (i, d) => { [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; draw(); };
    chosen.replaceChildren(...ids.map((id, i) => {
      const w = byId.get(id);
      return make("li", {}, make("span", { className: "row-pic small" }, pic(w)), make("div", { className: "grow" }, make("strong", { textContent: w.title }), make("p", { textContent: w.artist })),
        make("div", { className: "move" }, button("↑", () => move(i, -1), { disabled: !i, label: `Monter ${w.title}` }), button("↓", () => move(i, 1), { disabled: i === ids.length - 1, label: `Descendre ${w.title}` })),
        button("Retirer", () => { ids = ids.filter((x) => x !== id); draw(); }, { className: "link danger" }));
    }));
    const q = find.value.trim().toLowerCase();
    const shown = all.filter((w) => !ids.includes(w.id) && `${w.title} ${w.artist}`.toLowerCase().includes(q));
    found.replaceChildren(...shown.slice(0, 120).map((w) => {
      const b = make("button", { type: "button" }, pic(w), make("strong", { textContent: w.title }), make("span", { textContent: w.artist }));
      b.setAttribute("aria-label", `Ajouter ${w.title}, ${w.artist}`);
      b.addEventListener("click", () => { ids.push(w.id); draw(); });
      return make("li", {}, b);
    }));
    more.textContent = !shown.length ? "Aucune œuvre à ajouter." : shown.length > 120 ? `${shown.length - 120} autres œuvres : précisez la recherche.` : "";
  }
  find.addEventListener("input", draw);
  find.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  draw();
});

// Cartels ----------------------------------------------------------------------------------------------------------------
$$("[data-cartels]").forEach((box) => {
  $('[data-cartel="prix"]', box).addEventListener("change", (e) => $$("[data-prix]", box).forEach((x) => { x.hidden = !e.target.checked; }));
  $('[data-cartel="site"]', box).addEventListener("change", (e) => { $("[data-site]", box).hidden = !e.target.checked; });
  $$("[data-choix]", box).forEach((c) => c.addEventListener("change", () => c.closest(".cartel").classList.toggle("off", !c.checked)));
});

// Graphique --------------------------------------------------------------------------------------------------------------
$$("[data-chart]").forEach((chart) => {
  const tip = $(".tip", chart);
  const show = (b) => {
    $$(".on", chart).forEach((x) => x.classList.remove("on"));
    tip.hidden = !b;
    if (!b) return;
    b.firstElementChild.classList.add("on");
    tip.style.left = `${b.dataset.x}%`;
    tip.replaceChildren(make("strong", { textContent: b.dataset.n }), ` ${b.dataset.day}`);
  };
  $$(".plot button", chart).forEach((b) => {
    b.addEventListener("pointerenter", () => show(b));
    b.addEventListener("focus", () => show(b));
    b.addEventListener("blur", () => show(null));
  });
  $(".plot", chart).addEventListener("pointerleave", () => show(null));
});

// Vidéo : rien n'est chargé chez YouTube ou Vimeo avant le clic -----------------------------------------------------------
$$("button[data-video]").forEach((b) => b.addEventListener("click", () => {
  if (!/^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(b.dataset.video)) return;
  const f = make("iframe", { className: "video", title: b.dataset.title, allow: "autoplay; fullscreen; picture-in-picture", allowFullscreen: true, referrerPolicy: "strict-origin-when-cross-origin" });
  f.src = b.dataset.video;
  b.replaceWith(f);
}));

// Compte une visite, sans cookie --------------------------------------------------------------------------------------------
$$("[data-vue]").forEach((v) => {
  const body = new URLSearchParams({ site: v.dataset.vue, oeuvre: v.dataset.oeuvre });
  fetch("/vues", { method: "POST", body, keepalive: true }).catch(() => {});
});
