import { gameOgTitle, renderGameOg } from "@/lib/game-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = gameOgTitle("zakrecone-haslo");

export default function Image() {
  return renderGameOg("zakrecone-haslo");
}
