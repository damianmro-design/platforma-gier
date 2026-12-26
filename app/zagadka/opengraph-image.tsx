import { getDailyTeaser } from "@/lib/daily-teaser";
import { renderDailyGraphic } from "@/lib/daily-graphic";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Zagadka dnia na zaGRAj – odgadnij hasło";
export const revalidate = 300;

export default async function Image() {
  return renderDailyGraphic(await getDailyTeaser(), "og");
}
