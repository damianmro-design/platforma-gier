import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPartyPlayUserFromAccessToken } from "@/lib/partyplay-auth";
import { parseReferralCandidates, REFERRAL_COOKIE } from "@/lib/referral-capture.mjs";

export const dynamic = "force-dynamic";
const done = (status = 200) => new NextResponse(null, { status: status === 200 ? 204 : status, headers: { "Cache-Control": "private, no-store" } });

/** Polecenie po rejestracji przez Google. Odpowiedź nie zdradza, czy kod istnieje; warunki sprawdza baza. */
export async function POST(request: NextRequest) {
  try {
    if (process.env.ZAGRAJ_REFERRAL_CAPTURE_ENABLED !== "1" || process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1") return done();
    const candidates = parseReferralCandidates(request.cookies.get(REFERRAL_COOKIE)?.value);
    if (!candidates.length) return done();
    const user = await getPartyPlayUserFromAccessToken(request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1]);
    if (!user) return done(401);
    const url = process.env.ZAGRAJ_REWARD_SYNC_URL, key = process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
    if (url !== "https://ggxfccvrswbnxfuavnht.supabase.co" || !key || key.startsWith("sb_publishable_")) return done(503);
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await client.rpc("zagraj_claim_oauth_referral", { p_user: user.id, p_candidates: candidates.join(".") });
    if (error) console.warn("[referral] oauth claim failed", error.code);
    return done(error ? 503 : 200);
  } catch {
    return done(503);
  }
}
