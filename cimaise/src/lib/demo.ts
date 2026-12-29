import type { Work } from "./options";

// Œuvres d'illustration de la page d'accueil (fichiers dans public/demo).
const w = (id: number, file: string, width: number, height: number, title: string, technique: string, h: number, l: number, year: string, status: Work["status"], price: number | null): Work => ({
  id, title, technique, year, height: h, width: l, depth: null, series: "", description: "", video_url: "", title_en: "", technique_en: "", description_en: "", price_cents: price, status, visible: true,
  images: [{ id: file, src: `/demo/${file}-m.jpg`, large: `/demo/${file}-l.jpg`, width, height }],
});
export const demoWorks: Work[] = [
  w(1, "ines-1", 1280, 1600, "Marée basse", "Huile sur toile", 100, 80, "2025", "disponible", 180000),
  w(2, "tomas-1", 1600, 1200, "Relevé nº 4", "Eau-forte", 30, 40, "2024", "disponible", 24000),
  w(3, "maud-1", 1200, 1600, "Jardin de poche", "Papiers découpés", 40, 30, "2025", "vendue", null),
  w(4, "ines-2", 1600, 1280, "Midi, volets clos", "Huile sur toile", 80, 100, "2024", "reservee", null),
  w(5, "maud-2", 1600, 1600, "Conversation", "Papiers découpés", 50, 50, "2025", "disponible", 65000),
];
