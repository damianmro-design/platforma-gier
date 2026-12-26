import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAdminContext } from "@/lib/zagraj-admin-server";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const on = (name: string) => process.env[name] === "1";

/** Statystyki programu poleceń, tylko do odczytu i tylko dla właściciela. */
export async function GET(request: Request) {
  try {
    if (!on("ZAGRAJ_REFERRAL_ADMIN_ENABLED") || on("NEXT_PUBLIC_ZAGADAJ_DEMO")) return reply({ enabled: false }, 404);
    const context = await getAdminContext(request);
    if (!context || context.access.role !== "owner") return reply({ error: "Ten panel jest dostępny tylko dla właściciela." }, 403);

    const url = process.env.ZAGRAJ_REWARD_SYNC_URL, key = process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
    if (url !== "https://ggxfccvrswbnxfuavnht.supabase.co" || !key || key.startsWith("sb_publishable_")) {
      return reply({ error: "Brakuje konfiguracji połączenia z bazą nagród." }, 503);
    }
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.rpc("zagraj_referral_admin_summary");
    if (error?.code === "PGRST202") return reply({ error: "Migracja programu poleceń nie jest jeszcze wdrożona w bazie." }, 503);
    if (error || !data) return reply({ error: "Nie udało się pobrać statystyk." }, 503);
    return reply({
      enabled: true,
      summary: data,
      app: {
        capture: on("ZAGRAJ_REFERRAL_CAPTURE_ENABLED"),
        panel: on("ZAGRAJ_REFERRAL_PANEL_ENABLED"),
        hostGate: on("ZAGRAJ_REFERRAL_HOST_GATE_ENABLED"),
        serverOnlyRooms: process.env.ZAGRAJ_ROOM_CREATION_MODE === "server-only",
      },
    });
  } catch {
    return reply({ error: "Program chwilowo niedostępny." }, 503);
  }
}
