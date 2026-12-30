jQuery(($) => {
  const choisir = (options, fin) => { const m = wp.media(options); m.on("select", () => fin(m.state().get("selection").toJSON())); m.open(); };
  const mini = (a) => (a.sizes && (a.sizes.medium || a.sizes.thumbnail || a.sizes.full) || a).url;

  // Galerie
  const noter = ($g) => $g.nextAll("input").first().val($g.children().map((_, l) => l.dataset.id).get().join(",")).trigger("change");
  $(".murum-vignettes").sortable({ update() { noter($(this)); } });
  $(document).on("click", ".murum-ajouter-images", function () {
    const $g = $(this).prevAll(".murum-vignettes");
    choisir({ title: "Ajouter des images", library: { type: "image" }, multiple: "add", button: { text: "Ajouter à la galerie" } }, (l) => {
      l.forEach((a) => $("<li>").attr("data-id", a.id).append($("<img>").attr({ src: mini(a), alt: a.alt || "" }), $('<button type="button" class="murum-oter" aria-label="Retirer cette image">×</button>')).appendTo($g));
      noter($g);
    });
  });
  $(document).on("click", ".murum-oter", function () { const $g = $(this).closest("ul"); $(this).closest("li").remove(); noter($g); });

  // Image seule et audio
  $(document).on("click", ".murum-choisir-image", function () {
    const $b = $(this);
    choisir({ title: "Choisir une image", library: { type: "image" }, button: { text: "Utiliser cette image" } }, ([a]) => { $b.prev("input").val(a.id); $b.prevAll(".murum-apercu").empty().append($("<img>").attr({ src: mini(a), alt: "" })); });
  });
  $(document).on("click", ".murum-choisir-audio", function () {
    const $b = $(this);
    choisir({ title: "Choisir un fichier audio", library: { type: "audio" }, button: { text: "Utiliser ce fichier" } }, ([a]) => $b.prevAll("input").val(a.url));
  });

  // Lignes intitulé / contenu
  $(document).on("click", ".murum-ajouter-ligne", function () { const $l = $(this).prev().children().last().clone(); $l.find("input").val(""); $(this).prev().append($l); $l.find("input").first().trigger("focus"); });
  $(document).on("click", ".murum-oter-ligne", function () { const $l = $(this).parent(); $l.siblings().length ? $l.remove() : $l.find("input").val(""); });

  // Mur d'accueil
  const peindre = (s) => { const u = s.selectedOptions[0].dataset.img; s.parentElement.style.backgroundImage = u ? `url("${u}")` : ""; };
  $(".murum-brique select").each((_, s) => peindre(s)).on("change", (e) => peindre(e.target));

  // Reprise des contenus
  $("#murum-import").on("click", async function () {
    const etapes = JSON.parse(this.dataset.etapes), $etat = $("#murum-etat"), $barre = $("#murum-barre").prop("hidden", false), $al = $("#murum-alertes").empty();
    this.disabled = true;
    let soucis = 0;
    for (let n = 0; n < etapes.length; n++) {
      $etat.text(`${n + 1} sur ${etapes.length} : ${etapes[n]}`);
      let msg = ["Le serveur n’a pas répondu."];
      for (let essai = 0; essai < 2; essai++) {
        try { const r = await $.post(MURUM.ajax, { action: "murum_import", _ajax_nonce: MURUM.nonce, n }); msg = r.success ? r.data : [r.data]; if (!msg.length) break; } catch (e) { /* nouvel essai */ }
      }
      msg.forEach((m) => { soucis++; $("<li>").text(`${etapes[n]} : ${m}`).appendTo($al); });
      $barre.val(n + 1);
    }
    $etat.text(soucis ? `Reprise terminée avec ${soucis} problème(s), listés ci-dessous. Vous pouvez la relancer : seules les fiches incomplètes seront reprises.` : "Reprise terminée. Tout est en place.");
    this.disabled = false;
  });
});
