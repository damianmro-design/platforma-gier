import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { GUEST_COOKIE, GUEST_MAX_AGE, guestRoomsLeft, parseGuestRooms } from "@/lib/guest-plays.mjs";
import { getPartyPlayUserFromAccessToken } from "@/lib/partyplay-auth";
import { lookupPlatformRoom } from "@/lib/platform-db";

type Reason = "game-locked" | "login-required" | "guest-limit" | "starter-confirm" | "access-unavailable";

export class ReferralHostAccessError extends Error {
  constructor(public readonly reason: Reason, public readonly startersFree = 0) { super(reason); }
}

/** Pytanie do gracza, czy zająć grą jedno z darmowych miejsc na koncie. */
export type StarterConfirm = { starterConfirm: { startersFree: number } };
export function starterConfirmFrom(error: unknown): StarterConfirm | null {
  return error instanceof ReferralHostAccessError && error.reason === "starter-confirm"
    ? { starterConfirm: { startersFree: error.startersFree } } : null;
}

export type HostGrant = { guestRooms: string[] | null };

/**
 * Zasady tworzenia rozgrywki. Gość: kilka rozgrywek w dowolne gry. Konto: wybrane i odblokowane gry bez limitu.
 * Limity są w bazie (zagraj_game_access_policy), nie w kodzie. Dołączanie do gry nigdy tędy nie przechodzi.
 */
export async function assertReferralHostAccess(gameSlug: string, accessToken?: string, confirmStarter = false): Promise<HostGrant> {
  const open: HostGrant = { guestRooms: null };
  if (process.env.ZAGRAJ_REFERRAL_HOST_GATE_ENABLED !== "1") return open;
  if (process.env.ZAGRAJ_ROOM_CREATION_MODE !== "server-only") throw new Error("Kontrola dostępu nie jest skonfigurowana.");
  const user = accessToken ? await getPartyPlayUserFromAccessToken(accessToken) : null;
  // Wygasła sesja to nie gość: nie zużywaj rozgrywek bez konta za plecami gracza.
  if (accessToken && !user) throw new ReferralHostAccessError("login-required");
  const url = process.env.ZAGRAJ_REWARD_SYNC_URL;
  const key = process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
  if (url !== "https://ggxfccvrswbnxfuavnht.supabase.co" || !key || key.startsWith("sb_publishable_")) throw new ReferralHostAccessError("access-unavailable");
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("zagraj_host_access", { p_user: user?.id ?? null, p_slug: gameSlug });
  if (error) throw new ReferralHostAccessError("access-unavailable");

  switch (data?.access) {
    case "allowed":
      return open;
    case "gate_disabled":
      // Flaga aplikacji jest włączona, a flaga w bazie nie. Nie blokujemy graczy; panel administratora pokazuje rozjazd.
      console.warn("[referral] host gate enabled in app but disabled in database");
      return open;
    case "locked":
      throw new ReferralHostAccessError("game-locked");
    case "starter_available": {
      if (!confirmStarter) throw new ReferralHostAccessError("starter-confirm", Number(data.starters_free) || 1);
      const claim = await client.rpc("zagraj_claim_starter_game", { p_user: user?.id ?? null, p_slug: gameSlug });
      if (claim.data === "unlocked" || claim.data === "already_owned") return open;
      throw new ReferralHostAccessError(claim.data === "no_starters_left" ? "game-locked" : "access-unavailable");
    }
    case "login_required": {
      if (user) throw new ReferralHostAccessError("login-required");
      const limit = Number(data.guest_plays);
      const rooms = Number.isInteger(limit)
        ? await guestRoomsLeft(parseGuestRooms((await cookies()).get(GUEST_COOKIE)?.value), limit,
          async (code) => (await lookupPlatformRoom(code))?.status === "lobby")
        : null;
      if (!rooms) throw new ReferralHostAccessError("guest-limit");
      return { guestRooms: rooms };
    }
    default:
      throw new ReferralHostAccessError("access-unavailable");
  }
}

/** Zapisuje rozgrywkę gościa dopiero po udanym utworzeniu pokoju. */
export async function rememberGuestRoom(grant: HostGrant, code: string): Promise<void> {
  if (!grant.guestRooms) return;
  (await cookies()).set(GUEST_COOKIE, [...grant.guestRooms, code].join("."), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: GUEST_MAX_AGE,
  });
}
