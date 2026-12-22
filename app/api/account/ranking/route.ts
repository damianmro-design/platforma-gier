import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_AUTH_URL, PARTYPLAY_AUTH_KEY } from "@/lib/partyplay-auth";
import { resolveProfileFrame } from "@/lib/zagraj-profile-frames";
import {
  getPartyPlayRankingIdentitySourceFromAccessToken,
  getPartyPlayUserFromAccessToken,
} from "@/lib/partyplay-auth";
import { getPartyPlayRankingAggregates } from "@/lib/platform-db";
import { calculatePartyPlayProgress } from "@/lib/partyplay-progress";
import { isPartyPlayAvatarUnlocked } from "@/lib/partyplay-avatars";

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  return header.slice(7).trim() || null;
}

type RankingDraft = {
  rankingKey: string;
  isCurrentUser: boolean;
  displayName: string;
  avatar: string;
  xp: number;
  level: number;
  levelTitle: string;
  totalGames: number;
  totalWins: number;
  distinctGamesPlayed: number;
  totalBadges: number;
};

export async function GET(request: Request) {
  const accessToken = bearerToken(request);
  const currentUser = await getPartyPlayUserFromAccessToken(accessToken);

  if (!accessToken || !currentUser) {
    return NextResponse.json(
      { error: "Nie jesteś zalogowany." },
      { status: 401 },
    );
  }

  try {
    const [identities, aggregates] = await Promise.all([
      getPartyPlayRankingIdentitySourceFromAccessToken(accessToken),
      getPartyPlayRankingAggregates(accessToken),
    ]);

    const aggregateByUser = new Map(
      aggregates.map((item) => [item.rankingKey, item]),
    );

    const ranking: RankingDraft[] = identities
      .map((identity) => {
        const aggregate = aggregateByUser.get(identity.ranking_key);
        const platformGames = aggregate?.games ?? [];

        const progression = calculatePartyPlayProgress({
          polowanieGames: identity.polowanie_games,
          polowanieWins: identity.polowanie_wins,
          polowanieBadges: identity.polowanie_badges,
          platformGames: platformGames.map((game) => ({
            gameSlug: game.gameSlug,
            gamesCompleted: game.gamesCompleted,
            wins: game.wins,
          })),
          podPrzykrywka: aggregate?.podPrzykrywka,
        });

        const identityName = identity.display_name.trim();
        const aggregateName = aggregate?.displayName.trim() ?? "";
        const displayName =
          identityName && identityName !== "Gracz"
            ? identityName
            : aggregateName || identityName || "Gracz";

        const requestedAvatar = identity.profile_avatar_set
          ? identity.avatar
          : aggregate?.avatar || identity.avatar || "avatar-01";
        const avatar = isPartyPlayAvatarUnlocked(
          requestedAvatar,
          progression.level.level,
        )
          ? requestedAvatar
          : "avatar-01";

        return {
          rankingKey: identity.ranking_key,
          isCurrentUser: identity.is_current_user,
          displayName,
          avatar,
          xp: progression.xp,
          level: progression.level.level,
          levelTitle: progression.level.title,
          totalGames: progression.totalGames,
          totalWins: progression.totalWins,
          distinctGamesPlayed: progression.distinctGamesPlayed,
          totalBadges:
            progression.polowanieBadges +
            progression.partyPlayBadgesEarned,
        };
      })
      .filter((item) => item.totalGames > 0)
      .sort((a, b) => {
        if (b.xp !== a.xp) return b.xp - a.xp;
        if (b.totalWins !== a.totalWins) return b.totalWins - a.totalWins;
        if (b.distinctGamesPlayed !== a.distinctGamesPlayed) {
          return b.distinctGamesPlayed - a.distinctGamesPlayed;
        }
        if (b.totalGames !== a.totalGames) return b.totalGames - a.totalGames;
        return a.displayName.localeCompare(b.displayName, "pl");
      });

    // Ranking keys are not account IDs. Only resolve the authenticated viewer here.
    let ownFrame = "classic";
    const visibleFrames = new Map<string,string>();
    const profileIds = new Map<string,string>();
    try {
      const client = createClient(PARTYPLAY_AUTH_URL, PARTYPLAY_AUTH_KEY, {global:{headers:{Authorization:`Bearer ${accessToken}`}},auth:{persistSession:false,autoRefreshToken:false}});
      const {data,error} = await client.rpc("zagraj_visible_profile_frame",{p_other:currentUser.id});
      if(!error) ownFrame=resolveProfileFrame(data,15).id;
      const keys=ranking.slice(0,50).map(item=>item.rankingKey);
      const currentKey=ranking.find(item=>item.isCurrentUser)?.rankingKey;
      if(currentKey&&!keys.includes(currentKey))keys.push(currentKey);
      if(keys.length){const result=await client.rpc("zagraj_ranking_frames",{p_keys:keys});if(!result.error)for(const row of result.data??[])visibleFrames.set(row.ranking_key,resolveProfileFrame(row.frame_id,15).id);
        const ids=await client.rpc("zagraj_ranking_profile_ids",{p_keys:keys});
        if(!ids.error)for(const row of ids.data??[])profileIds.set(String(row.ranking_key),String(row.user_id));}
    } catch { /* Cosmetics must not break ranking. */ }
    const ranked = ranking.map((item, index) => ({
      rankPosition: index + 1,
      displayName: item.displayName,
      avatar: item.avatar,
      frameId: item.isCurrentUser ? ownFrame : (visibleFrames.get(item.rankingKey)??"classic"),
      xp: item.xp,
      level: item.level,
      levelTitle: item.levelTitle,
      gamesCompleted: item.totalGames,
      wins: item.totalWins,
      distinctGamesPlayed: item.distinctGamesPlayed,
      badges: item.totalBadges,
      isCurrentUser: item.isCurrentUser,
      profileId: item.isCurrentUser ? currentUser.id : (profileIds.get(item.rankingKey) ?? null),
    }));

    const top = ranked.slice(0, 50);
    const current = ranked.find((item) => item.isCurrentUser) ?? null;
    const currentOutsideTop =
      current && current.rankPosition > 50 ? current : null;

    return NextResponse.json({
      entries: top,
      currentOutsideTop,
      totalRanked: ranked.length,
      tieBreakers: [
        "XP",
        "zwycięstwa",
        "liczba różnych gier",
        "ukończone gry",
      ],
    });
  } catch {
    return NextResponse.json(
      { error: "Nie udało się pobrać rankingu zaGRAj." },
      { status: 500 },
    );
  }
}
