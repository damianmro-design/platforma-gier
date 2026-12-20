import { getPublishedGameCard } from "@/lib/zagraj-public-catalog-server";
import type { GamePageSeoSlug } from "@/lib/zagraj-game-page-seo";

export default async function GameStructuredData({ slug }: { slug: GamePageSeoSlug }) {
  const card = await getPublishedGameCard(slug);
  if (!card || !card.isVisible || card.external || card.status === "soon") return null;
  const url = "https://zagraj.fun/gry/" + slug;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Game",
    "@id": url + "#game",
    name: card.title,
    description: card.description,
    url,
    inLanguage: "pl",
    numberOfPlayers: {
      "@type": "QuantitativeValue",
      minValue: card.minPlayers,
      maxValue: card.maxPlayers,
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />;
}
