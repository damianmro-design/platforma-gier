import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAdminContext } from "@/lib/zagraj-admin-server";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const on = (name: string) => process.env[name] === "1";

/** Statystyki programu poleceń, tylko dla właściciela. */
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

/** Ręczne ponowienie nieudanego rozliczenia. Rolę, weryfikację dwuetapową i dziennik obsługuje baza. */
export async function POST(request: Request) {
  try {
    if (!on("ZAGRAJ_REFERRAL_ADMIN_ENABLED") || on("NEXT_PUBLIC_ZAGADAJ_DEMO")) return reply({ enabled: false }, 404);
    const context = await getAdminContext(request);
    if (!context || context.access.role !== "owner") return reply({ error: "Ten panel jest dostępny tylko dla właściciela." }, 403);
    const body = await request.json().catch(() => null) as { id?: unknown; reason?: unknown } | null;
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    if (typeof body?.id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.id)) return reply({ error: "Nieprawidłowe polecenie." }, 400);
    if (reason.length < 5 || reason.length > 300) return reply({ error: "Wpisz powód: od 5 do 300 znaków." }, 400);
    const { data, error } = await context.client.rpc("zagraj_referral_admin_retry", { p_referral: body.id, p_reason: reason });
    if (error?.message.includes("MFA_REQUIRED")) return reply({ error: "Najpierw potwierdź weryfikację dwuetapową.", code: "MFA_REQUIRED" }, 428);
    if (error) return reply({ error: "Nie udało się ponowić rozliczenia." }, 503);
    return reply({ result: data });
  } catch {
    return reply({ error: "Program chwilowo niedostępny." }, 503);
  }
}
