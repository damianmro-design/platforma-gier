// Czyste funkcje używane przez proxy.ts i rejestrację. Aktywne tylko z ZAGRAJ_REFERRAL_CAPTURE_ENABLED.
export const REFERRAL_COOKIE = "zagraj_ref";
export const REFERRAL_MAX_AGE = 30 * 24 * 60 * 60;
export function normalizeReferralCode(value) {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{12,32}$/.test(code) ? code : null;
}
// Cookie nie wie, czy kod istnieje, dlatego trzyma do 3 kodów w kolejności wejść.
// Baza przy zakładaniu konta wybiera pierwszy istniejący, więc zmyślony kod nie blokuje prawdziwego.
export const REFERRAL_MAX_CANDIDATES = 3;
export function parseReferralCandidates(value) {
  if (typeof value !== "string") return [];
  return [...new Set(value.split(".").map(normalizeReferralCode).filter(Boolean))].slice(0, REFERRAL_MAX_CANDIDATES);
}
/** Nowa wartość cookie albo null, gdy nie ma czego zapisywać. */
export function addReferralCandidate(existing, incoming) {
  const code = normalizeReferralCode(incoming);
  const current = parseReferralCandidates(existing);
  if (!code || current.includes(code) || current.length >= REFERRAL_MAX_CANDIDATES) return null;
  return [...current, code].join(".");
}
// A cookie is only a candidate, never proof of signup or reward eligibility.
export function referralCookieOptions(secure = true) {
  return { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: REFERRAL_MAX_AGE };
}
