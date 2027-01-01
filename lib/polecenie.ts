import type { SupabaseClient, User } from "@supabase/supabase-js";

// Kod z linku /rejestracja?polecenie=KOD. Zasady nagrody: docs/sql/zagraj-polecenia.sql.
const KEY = "zagraj_polecenie";
const CODE = /^[A-HJ-NP-Z2-9]{8}$/;

export function cleanReferral(value: unknown) {
  const code = String(value ?? "").trim().toUpperCase();
  return CODE.test(code) ? code : "";
}

export function readReferral() {
  try { return cleanReferral(window.localStorage.getItem(KEY)); } catch { return ""; }
}

export function saveReferral(code: string) {
  try { window.localStorage.setItem(KEY, code); } catch { /* tryb prywatny: kod idzie tylko z rejestracją */ }
}

/**
 * Zgłasza polecenie. Musi zadziałać przed naliczeniem żetonów, bo nagrodę uruchamia pierwsza gra w księdze.
 * Kod bierzemy z przeglądarki albo z konta, gdy mail potwierdzono na innym urządzeniu. Błąd nigdy nie blokuje żetonów.
 */
export async function claimReferral(supabase: SupabaseClient, user: User) {
  try {
    const code = readReferral() || cleanReferral(user.user_metadata?.referral);
    if (!code || user.is_anonymous || Date.now() - Date.parse(user.created_at) > 14 * 86_400_000) return;
    const { error } = await supabase.rpc("zagraj_claim_referral", { p_code: code });
    if (!error) window.localStorage.removeItem(KEY);
  } catch { /* spróbujemy przy następnym wejściu */ }
}
