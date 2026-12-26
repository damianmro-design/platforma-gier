export const INVITE_GAMES: Record<string, string>;
export const INVITE_TTL_MS: number;
export function gameInviteText(gameSlug: string, code: string, origin: string): string;
export function parseGameInvite(body: string | null | undefined): { game: string; code: string } | null;
export function inviteIsFresh(createdAt: string, now?: number): boolean;
