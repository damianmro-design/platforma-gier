import { DEFAULT_GAME_CARDS } from "@/lib/zagraj-catalog-defaults";
import { renderOgCard } from "@/lib/og-card";

type OgAccent = "violet" | "gold" | "pink" | "yellow" | "cyan" | "red";

export function gameOgTitle(slug: string) {
  const card = DEFAULT_GAME_CARDS.find((game) => game.slug === slug);
  return card ? `${card.title} | zaGRAj` : "zaGRAj";
}

// Obrazek udostępniania dla strony gry. Dane z domyślnego katalogu,
// żeby grafika generowała się przy budowaniu, bez zapytań do bazy.
export function renderGameOg(slug: string, code?: string) {
  const card = DEFAULT_GAME_CARDS.find((game) => game.slug === slug);
  if (!card) {
    return renderOgCard({ kicker: "Gry imprezowe", title: "zaGRAj", subtitle: "Gry imprezowe, które odpalasz w przeglądarce.", code });
  }
  return renderOgCard({
    kicker: code ? "Dołącz do gry" : card.eyebrow,
    title: card.title,
    subtitle: code ? "Otwórz link na telefonie i dołącz do pokoju." : card.description,
    chips: [card.players, card.time],
    accent: card.accent as OgAccent,
    code,
  });
}
