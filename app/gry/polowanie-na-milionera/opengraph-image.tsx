import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Polowanie na Milionera, gra zaGRAj";

export default function Image() {
  return renderInspirationOg("Kto z Was ukrywa milion?", ["polowanie-na-milionera"], "Zagrajcie na zagraj.fun");
}
