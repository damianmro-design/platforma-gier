import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Zasięg, gra quizowa zaGRAj";

export default function Image() {
  return renderInspirationOg("Pokonaj sąsiada, przejmij mapę", ["floor-party"], "Zagrajcie na zagraj.fun");
}
