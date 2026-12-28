import { cleanRoomCode } from "@/lib/room-code.mjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  advancePpPhase,
  autoStepAsPlayer,
  extendPpPhaseTimer,
  getPlatformPlayer,
  isPlatformRoomHost,
  getPpRoomMode,
  getPpState,
  lookupPlatformRoom,
  skipPpPlayer,
  submitPpAnswer,
  submitPpVote,
} from "@/lib/platform-db";

type RouteContext = {
  params: Promise<{ code: string }>;
};

function messageFor(error: unknown) {
  const raw = error instanceof Error ? error.message : "";
  if (raw.includes("Waiting for answers")) return "Czekamy jeszcze na odpowiedzi wszystkich graczy.";
  if (raw.includes("Waiting for votes")) return "Czekamy jeszcze na głosy wszystkich graczy.";
  if (raw.includes("Cannot vote self")) return "Nie możesz zagłosować na siebie.";
  if (raw.includes("Invalid answer")) return "Odpowiedź musi mieć od 1 do 120 znaków.";
  if (raw.includes("Not answer phase")) return "Teraz nie można już zmienić odpowiedzi.";
  if (raw.includes("Not vote phase")) return "Teraz nie trwa głosowanie.";
  if (raw.includes("Player still online")) return "Ten gracz jest nadal połączony z grą.";
  if (raw.includes("Cannot skip now")) return "W tej fazie nie można pominąć gracza.";
  if (raw.includes("Timer not extendable")) return "W tej fazie nie można przedłużyć czasu.";
  return "Nie udało się wykonać tej akcji.";
}

export async function GET(_request: Request, context: RouteContext) {
  const { code: rawCode } = await context.params;
  const code = cleanRoomCode(rawCode);
  const room = await lookupPlatformRoom(code);

  if (room && room.game_slug !== "pod-przykrywka") {
    return NextResponse.json({ error: "Nie znaleziono gry." }, { status: 404 });
  }

  const cookieStore = await cookies();
  const rawHostToken = cookieStore.get(`partyplay_host_${code}`)?.value ?? null;
  const playerToken = cookieStore.get(`partyplay_player_${code}`)?.value ?? null;
  const testView = cookieStore.get(`zagraj_test_view_${code}`)?.value ?? "host";
  const isHost = await isPlatformRoomHost(code, rawHostToken);
  const playMode = await getPpRoomMode(code);
  // Bez prowadzącego twórca pokoju jest graczem: nigdy nie dostaje widoku prowadzącego
  // (z hasłem Agentów), tylko przyciski sterowania przebiegiem gry.
  const hostToken = playMode === "auto" || testView === "player" || !isHost ? null : rawHostToken;

  if (hostToken) {
    const game = await getPpState(code, null, hostToken);
    if (!game || (!room && game.phase !== "result")) {
      return NextResponse.json({ error: "Nie znaleziono gry." }, { status: 404 });
    }
    return NextResponse.json({
      role: "host",
      room: {
        code: room?.code ?? code,
        status: room?.status ?? "finished",
        phase: room?.game_phase ?? game.phase,
      },
      game,
    });
  }

  if (playerToken) {
    const player = await getPlatformPlayer(code, playerToken);
    if (!player) {
      return NextResponse.json({ error: "Nie znaleziono gracza." }, { status: 401 });
    }

    const game = await getPpState(code, playerToken);
    if (!game || (!room && game.phase !== "result")) {
      return NextResponse.json({ error: "Nie znaleziono gry." }, { status: 404 });
    }

    return NextResponse.json({
      role: "player",
      playMode,
      controls: playMode === "auto" && isHost,
      room: {
        code: room?.code ?? code,
        status: room?.status ?? "finished",
        phase: room?.game_phase ?? game.phase,
      },
      player,
      game,
    });
  }

  if (!room) {
    return NextResponse.json({ error: "Nie znaleziono gry." }, { status: 404 });
  }

  return NextResponse.json({ error: "Brak dostępu do pokoju." }, { status: 401 });
}

export async function POST(request: Request, context: RouteContext) {
  const { code: rawCode } = await context.params;
  const code = cleanRoomCode(rawCode);
  const body = await request.json().catch(() => ({}));
  const action = String(body.action ?? "");
  const cookieStore = await cookies();
  const rawHostToken = cookieStore.get(`partyplay_host_${code}`)?.value ?? null;
  const hostToken = await isPlatformRoomHost(code, rawHostToken) ? rawHostToken : null;
  const playerToken = cookieStore.get(`partyplay_player_${code}`)?.value ?? null;

  try {
    if (action === "advance" && typeof body.expectedPhase === "string") {
      if (!playerToken) {
        return NextResponse.json({ error: "Ta akcja wymaga gracza." }, { status: 403 });
      }
      const phase = await autoStepAsPlayer(code, playerToken, action, body.expectedPhase);
      return NextResponse.json({ ok: Boolean(phase), phase });
    }

    if (action === "advance") {
      if (!hostToken) {
        return NextResponse.json({ error: "Tylko host może sterować przebiegiem gry." }, { status: 403 });
      }
      const phase = await advancePpPhase(code, hostToken);
      return NextResponse.json({ ok: true, phase });
    }

    if (action === "extend_timer") {
      if (!hostToken) {
        return NextResponse.json({ error: "Tylko host może przedłużać czas." }, { status: 403 });
      }
      const seconds = Math.min(Math.max(Number(body.seconds ?? 60) || 60, 15), 180);
      const bonusSeconds = await extendPpPhaseTimer(code, hostToken, seconds);
      return NextResponse.json({ ok: true, bonusSeconds });
    }

    if (action === "skip_player") {
      // Bez prowadzącego osobę offline może pominąć każdy gracz.
      if (!hostToken && playerToken && typeof body.expectedPhase === "string") {
        await autoStepAsPlayer(code, playerToken, `skip:${String(body.playerId ?? "")}`, body.expectedPhase);
        return NextResponse.json({ ok: true });
      }
      if (!hostToken) {
        return NextResponse.json({ error: "Tylko host może pominąć nieaktywnego gracza." }, { status: 403 });
      }
      const playerId = String(body.playerId ?? "").trim();
      if (!playerId) {
        return NextResponse.json({ error: "Nieprawidłowy gracz." }, { status: 400 });
      }
      await skipPpPlayer(code, hostToken, playerId);
      return NextResponse.json({ ok: true });
    }

    if (!playerToken) {
      return NextResponse.json({ error: "Ta akcja wymaga gracza." }, { status: 403 });
    }

    if (action === "answer") {
      const answer = String(body.answer ?? "").trim().slice(0, 120);
      await submitPpAnswer(code, playerToken, answer);
      return NextResponse.json({ ok: true });
    }

    if (action === "vote") {
      const targetPlayerId = String(body.targetPlayerId ?? "").trim();
      const voteType = String(body.voteType ?? "").trim();
      if (!targetPlayerId || !["suspicion", "final"].includes(voteType)) {
        return NextResponse.json({ error: "Nieprawidłowy głos." }, { status: 400 });
      }
      await submitPpVote(code, playerToken, targetPlayerId, voteType as "suspicion" | "final");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Nieznana akcja." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: messageFor(error) }, { status: 400 });
  }
}
