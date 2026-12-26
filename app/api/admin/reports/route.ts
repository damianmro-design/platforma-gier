import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/zagraj-admin-server";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const context = await getAdminContext(request);
  if (!context) return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 403, headers: noStore });
  const all = new URL(request.url).searchParams.get("all") === "1";
  const { data, error } = await context.client.rpc("zagraj_admin_reports", { p_include_resolved: all });
  if (error) return NextResponse.json({ error: "Nie udało się pobrać zgłoszeń." }, { status: 500, headers: noStore });
  return NextResponse.json(data, { headers: noStore });
}

export async function POST(request: Request) {
  const context = await getAdminContext(request);
  if (!context) return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 403, headers: noStore });
  const body = (await request.json().catch(() => null)) as { id?: string; resolution?: string } | null;
  if (!body?.id || !body.resolution) return NextResponse.json({ error: "Brak danych." }, { status: 400, headers: noStore });
  const { data, error } = await context.client.rpc("zagraj_admin_resolve_report", { p_id: body.id, p_resolution: body.resolution.slice(0, 300) });
  if (error) return NextResponse.json({ error: "Nie udało się zamknąć zgłoszenia." }, { status: 500, headers: noStore });
  return NextResponse.json({ ok: Boolean(data) }, { headers: noStore });
}
