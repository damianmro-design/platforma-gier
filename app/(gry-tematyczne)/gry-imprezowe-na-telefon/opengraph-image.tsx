import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Gry imprezowe na telefon od zaGRAj";

export default function Image() {
  return renderInspirationOg("Gry imprezowe na telefon", ["co-ludzie-powiedza", "va-banque"], "Zagrajcie na zagraj.fun");
}
