import { NextRequest, NextResponse } from "next/server";
import { parseReferralCandidates, REFERRAL_COOKIE } from "@/lib/referral-capture.mjs";
export const dynamic = "force-dynamic";
export function GET(request: NextRequest) {
  const enabled = process.env.ZAGRAJ_REFERRAL_CAPTURE_ENABLED === "1" && process.env.NEXT_PUBLIC_ZAGADAJ_DEMO !== "1";
  const code = enabled ? parseReferralCandidates(request.cookies.get(REFERRAL_COOKIE)?.value).join(".") || null : null;
  return NextResponse.json({ code }, { headers: { "Cache-Control": "private, no-store" } });
}
