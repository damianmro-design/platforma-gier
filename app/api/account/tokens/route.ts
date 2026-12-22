import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  PARTYPLAY_AUTH_KEY,
  PARTYPLAY_AUTH_URL,
  getPartyPlayUserFromAccessToken,
  getPolowanieCareerFromAccessToken,
  getPolowanieHistoryFromAccessToken,
} from "@/lib/partyplay-auth";
import { calculatePartyPlayProgress } from "@/lib/partyplay-progress";
import { getMyPartyPlayPlatformStats } from "@/lib/platform-db";
import { syncVerifiedRewardLevel, syncVerifiedTokens } from "@/lib/zagraj-reward-sync";

const NO_STORE = { "Cache-Control": "private, no-store" };

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  return header.slice(7).trim() || null;
}

/** Nalicza żetony za potwierdzone gry i zwraca saldo oraz historię zalogowanego gracza. */
export async function POST(request: Request) {
  const accessToken = bearerToken(request);
  const user = await getPartyPlayUserFromAccessToken(accessToken);
  if (!user || !accessToken) {
    return NextResponse.json({ error: "Nie jesteś zalogowany." }, { status: 401, headers: NO_STORE });
  }

  try {
    const [platform, polowanie, polowanieHistory] = await Promise.all([
      getMyPartyPlayPlatformStats(accessToken, { historyLimit: 200, historyOffset: 0 }),
      getPolowanieCareerFromAccessToken(accessToken),
      getPolowanieHistoryFromAccessToken(accessToken, 200, 0),
    ]);
    const progression = calculatePartyPlayProgress({
      polowanieGames: polowanie?.games_completed ?? 0,
      polowanieWins: polowanie?.wins ?? 0,
      polowanieBadges: polowanie?.badges_count ?? 0,
      platformGames: platform.summary.games.map((game) => ({
        gameSlug: game.gameSlug,
        gamesCompleted: Number(game.gamesCompleted ?? 0),
        wins: Number(game.wins ?? 0),
      })),
      podPrzykrywka: platform.podPrzykrywka,
    });
    const badges = progression.badges.filter((badge) => badge.earned).length + (polowanie?.badges_count ?? 0);
    const games = [...platform.history, ...polowanieHistory].map((item) => ({
      gameSlug: item.game_slug,
      completedAt: item.completed_at,
      won: Boolean(item.won),
    }));
    await syncVerifiedRewardLevel(user.id, progression.level.level).catch(() => null);
    await syncVerifiedTokens(user.id, games, progression.level.level, badges).catch(() => null);
  } catch {
    // Saldo nadal można odczytać, nawet gdy statystyki chwilowo nie działają.
  }

  const auth = createClient(PARTYPLAY_AUTH_URL, PARTYPLAY_AUTH_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await auth.rpc("zagraj_my_tokens");
  if (error || !data) {
    return NextResponse.json({ error: "Nie udało się wczytać żetonów." }, { status: 500, headers: NO_STORE });
  }
  return NextResponse.json(data, { headers: NO_STORE });
}
