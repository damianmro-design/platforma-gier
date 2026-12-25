// Pure helpers. Not wired to production proxy or signup yet.
export const REFERRAL_COOKIE = "zagraj_ref";
export const REFERRAL_MAX_AGE = 30 * 24 * 60 * 60;
export function normalizeReferralCode(value) {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{12,32}$/.test(code) ? code : null;
}
export function selectReferralCode(existing, incoming) {
  return normalizeReferralCode(existing) ?? normalizeReferralCode(incoming);
}
// A cookie is only a candidate, never proof of signup or reward eligibility.
export function referralCookieOptions(secure = true) {
  return { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: REFERRAL_MAX_AGE };
}
