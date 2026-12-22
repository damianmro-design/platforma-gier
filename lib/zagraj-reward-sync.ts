import "server-only";
import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_LEVELS } from "@/lib/partyplay-progress";

// Called only with a server-authenticated user and server-computed progression.
// Explicit opt-in; demo must never use production credentials or statistics.
export async function syncVerifiedRewardLevel(userId:string, level:number):Promise<number|null>{
 if(process.env.ZAGRAJ_REWARD_SYNC_ENABLED!=="1" || process.env.NEXT_PUBLIC_ZAGADAJ_DEMO==="1")return null;
 const url=process.env.ZAGRAJ_REWARD_SYNC_URL;
 const key=process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
 if(url!=="https://ggxfccvrswbnxfuavnht.supabase.co" || !key || !PARTYPLAY_LEVELS.some(x=>x.level===level))return null;
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.rpc("zagraj_sync_reward_level",{p_user:userId,p_level:level});
 if(error || typeof data!=="number")return null;
 return data;
}

export type TokenGameInput = { gameSlug: string; completedAt: string; won: boolean };

function warsawDay(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

// Nalicza żetony za potwierdzone gry, poziom i odznaki. Baza pilnuje limitu dziennego
// i tego, żeby ta sama gra nie była liczona dwa razy.
export async function syncVerifiedTokens(userId: string, games: TokenGameInput[], level: number, badges: number): Promise<number | null> {
  if (process.env.ZAGRAJ_REWARD_SYNC_ENABLED !== "1" || process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1") return null;
  const url = process.env.ZAGRAJ_REWARD_SYNC_URL;
  const key = process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
  if (url !== "https://ggxfccvrswbnxfuavnht.supabase.co" || !key || !PARTYPLAY_LEVELS.some((x) => x.level === level)) return null;
  const payload = games
    .map((game) => {
      const day = warsawDay(game.completedAt);
      return day && game.gameSlug ? { key: `${game.gameSlug}|${game.completedAt}`.slice(0, 150), day, won: game.won, game: game.gameSlug } : null;
    })
    .filter(Boolean)
    .slice(0, 400);
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("zagraj_credit_tokens", {
    p_user: userId,
    p_games: payload,
    p_level: level,
    p_badges: Math.max(0, Math.min(1000, Math.floor(badges))),
  });
  if (error || typeof data !== "number") return null;
  return data;
}
