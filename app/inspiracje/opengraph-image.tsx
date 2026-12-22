import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Inspiracje zaGRAj: pomysły na wspólny wieczór";

export default function Image() {
  return renderInspirationOg("Macie ekipę. Co robimy?");
}
