// Accueil : tirer une nouvelle épreuve
const feuille = document.querySelector('[data-epreuve]');
const bouton = document.querySelector('[data-tirer]');
if (feuille && bouton) {
  const numero = document.querySelector('[data-numero]');
  bouton.hidden = false;
  bouton.addEventListener('click', async () => {
    const n = 1 + Math.floor(Math.random() * 999);
    bouton.disabled = true;
    try {
      const r = await fetch('/epreuve?n=' + n);
      if (!r.ok) throw new Error(r.status);
      feuille.innerHTML = await r.text();
      numero.textContent = n;
    } catch {
      // L'épreuve affichée reste en place
    } finally {
      bouton.disabled = false;
    }
  });
}
// Formulaires : amener le lecteur au résumé des erreurs
document.querySelector('[data-focus]')?.focus();
