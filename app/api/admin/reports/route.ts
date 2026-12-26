import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/zagraj-admin-server";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const context = await getAdminContext(request);
  if (!context) return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 403, headers: noStore });
  const all = new URL(request.url).searchParams.get("all") === "1";
  const [messages, profiles] = await Promise.all([
    context.client.rpc("zagraj_admin_reports", { p_include_resolved: all }),
    context.client.rpc("zagraj_admin_profile_reports", { p_include_resolved: all }),
  ]);
  if (messages.error || profiles.error) return NextResponse.json({ error: "Nie udało się pobrać zgłoszeń." }, { status: 500, headers: noStore });
  return NextResponse.json({
    openCount: (messages.data?.openCount ?? 0) + (profiles.data?.openCount ?? 0),
    reports: messages.data?.reports ?? [],
    profileReports: profiles.data?.reports ?? [],
  }, { headers: noStore });
}

export async function POST(request: Request) {
  const context = await getAdminContext(request);
  if (!context) return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 403, headers: noStore });
  const body = (await request.json().catch(() => null)) as { id?: string; resolution?: string; kind?: string; reset?: boolean } | null;
  if (!body?.id || !body.resolution) return NextResponse.json({ error: "Brak danych." }, { status: 400, headers: noStore });
  const resolution = body.resolution.slice(0, 300);
  const { data, error } = body.kind === "profile"
    ? await context.client.rpc("zagraj_admin_resolve_profile_report", { p_id: body.id, p_resolution: resolution, p_reset: Boolean(body.reset) })
    : await context.client.rpc("zagraj_admin_resolve_report", { p_id: body.id, p_resolution: resolution });
  if (error) return NextResponse.json({ error: "Nie udało się zamknąć zgłoszenia." }, { status: 500, headers: noStore });
  return NextResponse.json({ ok: Boolean(data) }, { headers: noStore });
}
