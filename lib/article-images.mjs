// Obrazek w treści artykułu to osobna linia: ![opis obrazka](/artykuly/plik.webp "podpis")
// Dozwolone są tylko własne pliki z public/artykuly. Każdy ma wymiar 1200 × 1000 px.
export const ARTICLE_IMAGE_WIDTH = 1200;
export const ARTICLE_IMAGE_HEIGHT = 1000;
const LINE = /^!\[([^\]]+)\]\((\/artykuly\/[a-z0-9-]+\.webp)(?: "([^"]+)")?\)$/;

/** @param {string} line */
export function parseArticleImage(line) {
  const match = LINE.exec(line.trim());
  return match ? { alt: match[1], src: match[2], caption: match[3] ?? "" } : null;
}
