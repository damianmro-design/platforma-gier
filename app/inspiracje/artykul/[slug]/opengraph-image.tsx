import { notFound } from "next/navigation";
import { renderInspirationOg } from "@/lib/inspiration-og";
import { getArticleRecommendations } from "@/lib/zagraj-article-recommendations";
import { getPublishedArticle } from "@/lib/zagraj-public-articles-server";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Pomysł na wspólny wieczór od zaGRAj";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();
  // Brak listy gier nie powinien zabierać podglądu całemu artykułowi.
  const games = await getArticleRecommendations(article.slug, article.category_slug).then((result) => result.games.map((game) => game.slug)).catch(() => []);
  return renderInspirationOg(article.title, games);
}
