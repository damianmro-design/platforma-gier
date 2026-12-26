import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Integracja firmowa we Wrocławiu z grą Polowanie na Milionera";

export default function Image() {
  return renderInspirationOg("Integracja, na której ktoś ukrywa milion", ["polowanie-na-milionera"], "Dla firm we Wrocławiu, zagraj.fun");
}
