import { renderOgCard } from "@/lib/og-card";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "zaGRAj – gry imprezowe online";

export default function Image() {
  return renderOgCard({
    kicker: "Gry na wspólny wieczór",
    title: "Gry imprezowe w przeglądarce",
    subtitle: "Quizy, teleturnieje i gry towarzyskie. Znajomi dołączają telefonem, bez instalowania aplikacji.",
    chips: ["2–20 graczy", "telefon + TV"],
  });
}
