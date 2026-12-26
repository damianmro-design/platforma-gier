export const REFERRAL_COOKIE: "zagraj_ref";
export const REFERRAL_MAX_AGE: number;
export function normalizeReferralCode(value: unknown): string | null;
export const REFERRAL_MAX_CANDIDATES: number;
export function parseReferralCandidates(value: unknown): string[];
export function addReferralCandidate(existing: unknown, incoming: unknown): string | null;
export function referralCookieOptions(secure?: boolean): {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
};
