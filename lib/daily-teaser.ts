import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_AUTH_KEY, PARTYPLAY_AUTH_URL } from "@/lib/partyplay-auth";

export type DailyTeaser = { available: boolean; number: number; category: string; mask: string };

/** Dzisiejsza zagadka bez odpowiedzi: numer, kategoria i puste pola. */
export async function getDailyTeaser(): Promise<DailyTeaser | null> {
  try {
    const client = createClient(PARTYPLAY_AUTH_URL, PARTYPLAY_AUTH_KEY, { auth: { persistSession: false } });
    const { data } = await client.rpc("zagraj_daily_teaser");
    return data && (data as DailyTeaser).available ? (data as DailyTeaser) : null;
  } catch {
    return null;
  }
}
