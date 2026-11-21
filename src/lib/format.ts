const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function price(cents: number) {
  return eur.format(cents / 100);
}

/** Date de livraison estimée : expédition sous 24 h ouvrées + 2 à 3 jours ouvrés. */
export function deliveryWindow(from = new Date()) {
  const addBusinessDays = (d: Date, n: number) => {
    const r = new Date(d);
    while (n > 0) {
      r.setDate(r.getDate() + 1);
      if (r.getDay() !== 0 && r.getDay() !== 6) n--;
    }
    return r;
  };
  const fmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return { min: fmt.format(addBusinessDays(from, 3)), max: fmt.format(addBusinessDays(from, 4)) };
}
