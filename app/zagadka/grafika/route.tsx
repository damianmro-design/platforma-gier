import { getDailyTeaser } from "@/lib/daily-teaser";
import { renderDailyGraphic } from "@/lib/daily-graphic";

export const revalidate = 300;

// Grafika na relację: /zagadka/grafika (pionowa) albo /zagadka/grafika?format=og (pozioma).
export async function GET(request: Request) {
  const format = new URL(request.url).searchParams.get("format") === "og" ? "og" : "story";
  return renderDailyGraphic(await getDailyTeaser(), format);
}
