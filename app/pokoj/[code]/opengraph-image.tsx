import { cleanRoomCode } from "@/lib/room-code.mjs";
import { lookupPlatformRoom } from "@/lib/platform-db";
import { renderGameOg } from "@/lib/game-og";
import { renderOgCard } from "@/lib/og-card";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Zaproszenie do pokoju w zaGRAj";

// Podgląd zaproszenia: link do pokoju wysłany na Messengerze pokazuje grę i kod.
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  let gameSlug = "";
  if (code) {
    try {
      gameSlug = (await lookupPlatformRoom(code))?.game_slug ?? "";
    } catch {
      gameSlug = "";
    }
  }
  if (gameSlug) return renderGameOg(gameSlug, code);
  return renderOgCard({
    kicker: "Dołącz do gry",
    title: "Zaproszenie do pokoju",
    subtitle: "Otwórz link na telefonie i dołącz do znajomych.",
    code: code || undefined,
  });
}
