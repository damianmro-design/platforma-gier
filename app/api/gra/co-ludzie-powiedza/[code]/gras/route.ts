import { cleanRoomCode } from "@/lib/room-code.mjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getClpPlayMode, isPlatformRoomHost } from "@/lib/platform-db";

type RouteContext = { params: Promise<{ code: string }> };

// Tryb gry i to, czy ta osoba (twórca pokoju) steruje tempem za Grasia.
export async function GET(_request: Request, context: RouteContext) {
  const { code: rawCode } = await context.params;
  const code = cleanRoomCode(rawCode);
  if (!code) return NextResponse.json({ error: "Zły kod." }, { status: 400 });
  const cookieStore = await cookies();
  const playMode = await getClpPlayMode(code).catch(() => "host" as const);
  const rawHostToken = cookieStore.get(`partyplay_host_${code}`)?.value ?? null;
  const controls = playMode === "auto" && (await isPlatformRoomHost(code, rawHostToken));
  return NextResponse.json({ playMode, controls });
}
