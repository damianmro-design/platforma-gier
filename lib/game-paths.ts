// Publiczne adresy stron gier. Wewnętrzny identyfikator (slug) zostaje bez zmian,
// ale dwie gry mają nowe nazwy i adresy, bo stare nazwy są cudzymi znakami towarowymi.
const RENAMED: Record<string, string> = {
  "va-banque": "/gry/licytacja",
  "co-ludzie-powiedza": "/gry/co-wy-na-to",
};

export function gamePagePath(slug: string) {
  return RENAMED[slug] ?? `/gry/${slug}`;
}
