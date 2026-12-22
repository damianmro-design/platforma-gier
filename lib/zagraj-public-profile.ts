export type PublicProfileBadge = { code: string; title: string; icon: string };

export type PublicProfile = {
  userId: string;
  displayName: string;
  avatar: string;
  frame: string;
  memberSince: string | null;
  moodPreset: string | null;
  moodCustom: string | null;
  about: string | null;
  favoriteGame: string | null;
  friendStatus: "self" | "friend" | "outgoing" | "incoming" | "none";
  canMessage: boolean;
  canFriend: boolean;
  active: boolean;
  level: { level: number; title: string };
  stats: { games: number; wins: number; badges: number; distinctGames: number };
  badges: PublicProfileBadge[];
  recent: Array<{ gameSlug: string; placement: number | null; won: boolean; completedAt: string }>;
  topGames: Array<{ gameSlug: string; gamesCompleted: number; wins: number }>;
  statsAvailable: boolean;
  cover: string | null;
  giftsTotal: number;
  gifts: Array<{ id: number; item: string; at: string; fromId: string | null; fromName: string }>;
};

const MONTHS = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

/** "2026-09" → "od września 2026" */
export function memberSinceLabel(value: string | null) {
  const match = value?.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `od ${month} ${match[1]}` : null;
}

export function shortDateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
