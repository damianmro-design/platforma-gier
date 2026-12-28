import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Gry dla dwojga na zaGRAj";

export default function Image() {
  return renderInspirationOg("Gry dla dwojga online", ["tylko-my", "szyfr"], "Zagrajcie na zagraj.fun");
}
