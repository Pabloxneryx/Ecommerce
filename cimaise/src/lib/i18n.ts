// Textes des sites d'artistes, en français et en anglais.
export type Lang = "fr" | "en";

const fr = {
  works: "Œuvres", about: "À propos", contact: "Contact", news: "Actualités", siteNav: "Site de l'artiste", seriesNav: "Séries", all: "Toutes",
  empty: "L'accrochage est en préparation.", scroll: "Œuvres, défilement horizontal", rights: "Œuvres protégées, reproduction interdite sans accord.",
  hosted: "Hébergé par", report: "Signaler", other: "English", series: "Série", ask: "Demander des informations", near: "Œuvres voisines", big: "Voir en grand", view: "vue",
  portrait: "Portrait de", statement: "Démarche", shows: "Expositions", solo: "personnelle", group: "collective", visit: "Vidéo",
  write: "Écrire à", regarding: "À propos de", name: "Votre nom", email: "Votre e-mail", message: "Message", send: "Envoyer", wait: "Un instant…",
  hello: (t: string) => `Bonjour,\n\nJe m'intéresse à « ${t} ». `, privacy: "Vos coordonnées sont transmises à l'artiste pour vous répondre, et à personne d'autre.", privacyLink: "Confidentialité",
  coming: "À venir", more: "En savoir plus", noNews: "Rien à annoncer pour l'instant.", allNews: "Toutes les actualités",
  follow: "Suivre cet artiste", followHint: "Recevez ses actualités par e-mail. Un lien de désinscription figure dans chaque message.", subscribe: "M'abonner",
  play: "Lire la vidéo", playHint: "La lecture se fait chez", trap: "Ne pas remplir",
};
const en: typeof fr = {
  works: "Works", about: "About", contact: "Contact", news: "News", siteNav: "Artist's site", seriesNav: "Series", all: "All",
  empty: "The works are being hung.", scroll: "Works, horizontal scroll", rights: "All works protected. No reproduction without permission.",
  hosted: "Hosted by", report: "Report", other: "Français", series: "Series", ask: "Ask about this work", near: "Neighbouring works", big: "View larger", view: "view",
  portrait: "Portrait of", statement: "Statement", shows: "Exhibitions", solo: "solo", group: "group", visit: "Video",
  write: "Write to", regarding: "About", name: "Your name", email: "Your email", message: "Message", send: "Send", wait: "One moment…",
  hello: (t) => `Hello,\n\nI am interested in “${t}”. `, privacy: "Your details go to the artist so they can reply, and to no one else.", privacyLink: "Privacy (in French)",
  coming: "Upcoming", more: "Find out more", noNews: "Nothing to announce right now.", allNews: "All news",
  follow: "Follow this artist", followHint: "Get their news by email. Every message has an unsubscribe link.", subscribe: "Subscribe",
  play: "Play the video", playHint: "Playback is provided by", trap: "Leave empty",
};
export const ui = (lang: Lang) => (lang === "en" ? en : fr);

export const STATUS_EN: Record<string, string> = { disponible: "Available", reservee: "Reserved", vendue: "Sold", "hors-vente": "Not for sale" };
const DISCIPLINE_EN: Record<string, string> = { Peinture: "Painting", Dessin: "Drawing", "Gravure et estampe": "Printmaking", Photographie: "Photography", Céramique: "Ceramics", "Art textile": "Textile art", "Art numérique": "Digital art", Autre: "Visual art" };
export const disciplineName = (d: string, lang: Lang) => (lang === "en" ? (DISCIPLINE_EN[d] ?? d) : d);

const ERRORS_EN: Record<string, string> = {
  "Vérifiez les champs signalés.": "Please check the highlighted fields.",
  "Indiquez votre nom.": "Please enter your name.",
  "Indiquez une adresse e-mail valide.": "Please enter a valid email address.",
  "Écrivez votre message.": "Please write your message.",
  "Message envoyé. L'artiste vous répondra directement par e-mail.": "Message sent. The artist will reply to you by email.",
  "Vous avez envoyé beaucoup de messages. Réessayez dans une heure.": "You have sent a lot of messages. Please try again in an hour.",
  "Ce site n'est pas en ligne : le message n'a pas été envoyé.": "This site is offline: your message was not sent.",
  "Presque fini : ouvrez le lien que nous venons de vous envoyer par e-mail.": "Almost done: open the link we have just emailed you.",
  "L'abonnement est indisponible pour le moment.": "Subscriptions are unavailable right now.",
  "Trop de demandes. Réessayez dans une heure.": "Too many requests. Please try again in an hour.",
};
export const say = (s: string, lang: Lang) => (lang === "en" ? (ERRORS_EN[s] ?? s) : s);

const day = (lang: Lang) => new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** Dates au format AAAA-MM-JJ. */
export const formatDays = (a: string, b: string, lang: Lang = "fr") => (a === b ? day(lang).format(new Date(a)) : day(lang).formatRange(new Date(a), new Date(b)));
export const formatStamp = (d: Date, lang: Lang = "fr") => new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(d);

export const EVENT_KINDS = { exposition: "Exposition", vernissage: "Vernissage", "portes-ouvertes": "Portes ouvertes", atelier: "Atelier ou stage", rencontre: "Rencontre" } as const;
const EVENT_EN: Record<string, string> = { exposition: "Exhibition", vernissage: "Opening", "portes-ouvertes": "Open studio", atelier: "Workshop", rencontre: "Talk" };
export const eventKind = (k: string, lang: Lang = "fr") => (lang === "en" ? EVENT_EN[k] : EVENT_KINDS[k as keyof typeof EVENT_KINDS]) ?? k;
