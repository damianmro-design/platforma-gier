import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPartyPlayUserFromAccessToken } from "@/lib/partyplay-auth";

export class ReferralHostAccessError extends Error {
  constructor(public readonly reason: "game-locked" | "login-required" | "access-unavailable") { super(reason); }
}
export async function assertReferralHostAccess(gameSlug: string, accessToken?: string): Promise<void> {
  if (process.env.ZAGRAJ_REFERRAL_HOST_GATE_ENABLED !== "1") return;
  if (process.env.ZAGRAJ_ROOM_CREATION_MODE !== "server-only") throw new Error("Kontrola dostępu nie jest skonfigurowana.");
  if (!accessToken) throw new ReferralHostAccessError("login-required");
  const user = await getPartyPlayUserFromAccessToken(accessToken);
  if (!user) throw new ReferralHostAccessError("login-required");
  const url = process.env.ZAGRAJ_REWARD_SYNC_URL;
  const key = process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
  if (url !== "https://ggxfccvrswbnxfuavnht.supabase.co" || !key || key.startsWith("sb_publishable_")) throw new Error("Kontrola dostępu chwilowo niedostępna.");
  const client = createClient(url, key, {auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error} = await client.rpc("zagraj_check_host_access",{p_user:user.id,p_slug:gameSlug});
  if (error) throw new Error("Kontrola dostępu chwilowo niedostępna.");
  if (data === "allowed") return;
  if (data === "gate_disabled") {
    // Flaga aplikacji jest włączona, a flaga w bazie nie. Nie blokujemy graczy; panel administratora pokazuje rozjazd.
    console.warn("[referral] host gate enabled in app but disabled in database");
    return;
  }
  if (data === "locked") throw new ReferralHostAccessError("game-locked");
  if (data === "login_required") throw new ReferralHostAccessError("login-required");
  throw new ReferralHostAccessError("access-unavailable");
}
