import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_AUTH_KEY, PARTYPLAY_AUTH_URL, getPartyPlayUserFromAccessToken } from "@/lib/partyplay-auth";
import { calculatePartyPlayProgress } from "@/lib/partyplay-progress";
import { getPartyPlayPublicStats, type PartyPlayPublicStats } from "@/lib/platform-db";
import type { PublicProfile, PublicProfileBadge } from "@/lib/zagraj-public-profile";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_STORE = { "Cache-Control": "private, no-store" };

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  return header.slice(7).trim() || null;
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const accessToken = bearerToken(request);
  const viewer = await getPartyPlayUserFromAccessToken(accessToken);
  if (!viewer || !accessToken) {
    return NextResponse.json({ error: "Zaloguj się, aby oglądać profile graczy." }, { status: 401, headers: NO_STORE });
  }
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "Nie znaleziono gracza." }, { status: 404, headers: NO_STORE });
  }

  const auth = createClient(PARTYPLAY_AUTH_URL, PARTYPLAY_AUTH_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  // Baza sama sprawdza blokady i to, czy oglądający jest zalogowany. null = profil niedostępny.
  const { data: base, error } = await auth.rpc("zagraj_public_profile", { p_user: id });
  if (error) {
    return NextResponse.json({ error: "Nie udało się wczytać profilu." }, { status: 500, headers: NO_STORE });
  }
  if (!base) {
    return NextResponse.json({ error: "Ten profil jest niedostępny." }, { status: 404, headers: NO_STORE });
  }
  const raw = base as Record<string, unknown>;
  const polowanie = (raw.polowanie ?? {}) as Record<string, unknown>;

  let stats: PartyPlayPublicStats | null = null;
  try {
    stats = await getPartyPlayPublicStats(accessToken, id);
  } catch {
    stats = null;
  }

  const progression = calculatePartyPlayProgress({
    polowanieGames: Number(polowanie.games ?? 0),
    polowanieWins: Number(polowanie.wins ?? 0),
    polowanieBadges: Number(polowanie.badges ?? 0),
    platformGames: stats?.summary.games ?? [],
    podPrzykrywka: stats?.podPrzykrywka,
  });

  const polowanieBadges = Array.isArray(raw.polowanieBadges) ? (raw.polowanieBadges as PublicProfileBadge[]) : [];
  const badges: PublicProfileBadge[] = [
    ...progression.badges.filter((badge) => badge.earned).map((badge) => ({ code: badge.code, title: badge.title, icon: badge.icon })),
    ...polowanieBadges.map((badge) => ({ code: String(badge.code), title: String(badge.title), icon: String(badge.icon || "🏅") })),
  ];

  const games = [
    ...(stats?.summary.games ?? []),
    ...(Number(polowanie.games ?? 0) > 0
      ? [{ gameSlug: "polowanie-na-milionera", gamesCompleted: Number(polowanie.games ?? 0), wins: Number(polowanie.wins ?? 0) }]
      : []),
  ].sort((a, b) => b.gamesCompleted - a.gamesCompleted);

  const polowanieRecent = Array.isArray(raw.polowanieRecent)
    ? (raw.polowanieRecent as Array<Record<string, unknown>>)
        .filter((item) => typeof item.at === "string")
        .map((item) => ({
          gameSlug: "polowanie-na-milionera",
          placement: item.placement == null ? null : Number(item.placement),
          won: Boolean(item.won),
          completedAt: String(item.at),
        }))
    : [];
  const recent = [
    ...(stats?.recent ?? []).map((item) => ({
      gameSlug: item.game_slug,
      placement: item.placement,
      won: item.won,
      completedAt: item.completed_at,
    })),
    ...polowanieRecent,
  ]
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
    .slice(0, 10);

  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);
  const friendStatus = ["self", "friend", "outgoing", "incoming", "none"].includes(String(raw.friendStatus))
    ? (raw.friendStatus as PublicProfile["friendStatus"])
    : "none";

  const profile: PublicProfile = {
    userId: id,
    displayName: String(raw.displayName ?? "Gracz"),
    avatar: String(raw.avatar ?? "avatar-01"),
    frame: String(raw.frame ?? "classic"),
    memberSince: text(raw.memberSince),
    moodPreset: text(raw.moodPreset),
    moodCustom: text(raw.moodCustom),
    about: text(raw.about),
    favoriteGame: text(raw.favoriteGame),
    friendStatus,
    canMessage: Boolean(raw.canMessage),
    canFriend: Boolean(raw.canFriend),
    active: Boolean(raw.active),
    level: { level: progression.level.level, title: progression.level.title },
    stats: {
      games: progression.totalGames,
      wins: progression.totalWins,
      badges: badges.length,
      distinctGames: progression.distinctGamesPlayed,
    },
    badges,
    recent,
    topGames: games.slice(0, 4),
    statsAvailable: stats !== null,
    cover: text(raw.cover),
    giftsTotal: Number(raw.giftsTotal ?? 0),
    gifts: Array.isArray(raw.gifts)
      ? (raw.gifts as Array<Record<string, unknown>>).map((gift) => ({
          id: Number(gift.id),
          item: String(gift.item ?? ""),
          at: String(gift.at ?? ""),
          fromId: typeof gift.fromId === "string" ? gift.fromId : null,
          fromName: String(gift.fromName ?? "Gracz"),
        }))
      : [],
  };

  return NextResponse.json(profile, { headers: NO_STORE });
}
