import { isTextClean, NAME_NOT_ALLOWED } from "@/lib/name-filter.mjs";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readJsonObjectLimited } from "@/lib/request-guards.mjs";
import { getPartyPlayUserFromAccessToken } from "@/lib/partyplay-auth";
import {
  assignPlatformTeams,
  getAktaNocyRoomConfig,
  getPpRoomMode,
  getClpPlayMode,
  getPlatformPlayer,
  getPlatformRecoveryCode,
  joinPlatformRoom,
  joinPlatformRoomAccount,
  recoverPlatformPlayer,
  requestPlatformRejoin,
  consumePlatformRejoin,
  listPlatformRejoinRequests,
  approvePlatformRejoin,
  listPlatformLobby,
  lookupPlatformRoom,
  setPlatformPlayerReady,
  startPlatformRoom,
  isPlatformTestRoomHost,
  isPlatformRoomHost,
} from "@/lib/platform-db";

type RouteContext = {
  params: Promise<{ code: string }>;
};

function cookieNames(code: string) {
  return {
    host: `partyplay_host_${code}`,
    player: `partyplay_player_${code}`,
    rejoin: `partyplay_rejoin_${code}`,
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const { code: rawCode } = await context.params;
  const code = cleanRoomCode(rawCode);
  if (!code) return NextResponse.json({ error: "Nieprawidłowy kod pokoju." }, { status: 404 });

  const room = await lookupPlatformRoom(code);
  if (!room) {
    return NextResponse.json({ error: "Pokój nie istnieje." }, { status: 404 });
  }

  const cookieStore = await cookies();
  const names = cookieNames(code);
  const hostToken = cookieStore.get(names.host)?.value ?? null;
  let playerToken = cookieStore.get(names.player)?.value ?? null;
  const rejoinToken = cookieStore.get(names.rejoin)?.value ?? null;
  let restoredPlayerToken: string | null = null;

  if (!playerToken && rejoinToken && room.status === "active") {
    const restored = await consumePlatformRejoin(code, rejoinToken);
    if (restored?.player_token) {
      playerToken = restored.player_token;
      restoredPlayerToken = restored.player_token;
    }
  }

  const [players, currentPlayer, recoveryCode, isHost, isTest, aktaConfig, rejoinRequests, ppMode, clpPlayMode] = await Promise.all([
    listPlatformLobby(code),
    playerToken ? getPlatformPlayer(code, playerToken) : Promise.resolve(null),
    playerToken ? getPlatformRecoveryCode(code, playerToken) : Promise.resolve(null),
    hostToken ? isPlatformRoomHost(code, hostToken) : Promise.resolve(false),
    hostToken ? isPlatformTestRoomHost(code, hostToken) : Promise.resolve(false),
    room.game_slug === "akta-nocy" ? getAktaNocyRoomConfig(code) : Promise.resolve(null),
    hostToken && room.status === "active"
      ? listPlatformRejoinRequests(code, hostToken)
      : Promise.resolve([]),
    room.game_slug === "pod-przykrywka" ? getPpRoomMode(code).catch(() => "host" as const) : Promise.resolve(null),
    room.game_slug === "co-ludzie-powiedza" ? getClpPlayMode(code).catch(() => "host" as const) : Promise.resolve(null),
  ]);

  const response = NextResponse.json({
    room: {
      code: room.code,
      gameSlug: room.game_slug,
      status: room.status,
      isTest,
      aktaCase: aktaConfig?.case_key ?? null,
      aktaMode: aktaConfig?.play_mode ?? null,
      ppMode,
      clpPlayMode,
    },
    players,
    currentPlayerId: currentPlayer?.id ?? null,
    recoveryCode,
    isHost,
    rejoinRequests,
  });

  if (restoredPlayerToken) {
    response.cookies.set(names.player, restoredPlayerToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    response.cookies.delete(names.rejoin);
  }

  return response;
}

export async function POST(request: Request, context: RouteContext) {
  const { code: rawCode } = await context.params;
  const code = cleanRoomCode(rawCode);
  if (!code) return NextResponse.json({ error: "Nieprawidłowy kod pokoju." }, { status: 404 });
  const parsed = await readJsonObjectLimited(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.body;
  const action = String(body.action ?? "");
  const cookieStore = await cookies();
  const names = cookieNames(code);

  try {
    if (action === "join") {
      const existingToken = cookieStore.get(names.player)?.value;

      if (existingToken) {
        const existingPlayer = await getPlatformPlayer(code, existingToken);
        if (existingPlayer) {
          return NextResponse.json({ ok: true, player: existingPlayer });
        }
      }

      const name = String(body.name ?? "").trim().slice(0, 20);
      if (!isTextClean(name)) {
        return NextResponse.json({ error: NAME_NOT_ALLOWED }, { status: 400 });
      }
      const avatar = String(body.avatar ?? "");
      const partyPlayAccessToken = String(body.partyPlayAccessToken ?? "").trim();
      const partyPlayUser = partyPlayAccessToken
        ? await getPartyPlayUserFromAccessToken(partyPlayAccessToken)
        : null;

      const player = partyPlayUser
        ? await joinPlatformRoomAccount(code, name, avatar, partyPlayAccessToken)
        : await joinPlatformRoom(code, name, avatar);

      const response = NextResponse.json({ ok: true, player });
      response.cookies.set(names.player, player.player_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return response;
    }

    if (action === "requestRejoin") {
      const name = String(body.name ?? "").trim().slice(0, 20);
      if (!name) {
        return NextResponse.json({ error: "Wybierz swoje imię." }, { status: 400 });
      }

      const request = await requestPlatformRejoin(code, name);
      if (!request) {
        return NextResponse.json({ error: "Nie znaleziono gracza o takim imieniu." }, { status: 404 });
      }

      const response = NextResponse.json({
        ok: true,
        pending: true,
        displayName: request.displayName,
      });
      response.cookies.set(names.rejoin, request.requestToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 10,
      });
      return response;
    }

    if (action === "approveRejoin") {
      const hostToken = cookieStore.get(names.host)?.value ?? null;
      const requestId = String(body.requestId ?? "").trim();

      if (!hostToken || !(await isPlatformRoomHost(code, hostToken))) {
        return NextResponse.json(
          { error: "Tylko osoba, która utworzyła pokój, może zatwierdzić powrót." },
          { status: 403 },
        );
      }

      if (!requestId) {
        return NextResponse.json({ error: "Brak prośby o powrót." }, { status: 400 });
      }

      const ok = await approvePlatformRejoin(code, hostToken, requestId);
      if (!ok) {
        return NextResponse.json(
          { error: "Ta prośba wygasła albo została już obsłużona." },
          { status: 409 },
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "recover") {
      const name = String(body.name ?? "").trim().slice(0, 20);
      const recoveryCode = String(body.recoveryCode ?? "")
        .trim()
        .toUpperCase()
        .replace(/[\s-]/g, "");

      if (!name || !/^[A-Z0-9]{6}$/.test(recoveryCode)) {
        return NextResponse.json(
          { error: "Wpisz imię i 6-znakowy kod powrotu." },
          { status: 400 },
        );
      }

      const player = await recoverPlatformPlayer(code, name, recoveryCode);
      if (!player) {
        return NextResponse.json(
          { error: "Nie znaleziono gracza z takim imieniem i kodem powrotu." },
          { status: 404 },
        );
      }

      const response = NextResponse.json({ ok: true, player });
      response.cookies.set(names.player, player.player_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return response;
    }

    if (action === "ready") {
      const playerToken = cookieStore.get(names.player)?.value;
      if (!playerToken) {
        return NextResponse.json({ error: "Najpierw dołącz do pokoju." }, { status: 401 });
      }

      const ok = await setPlatformPlayerReady(code, playerToken, Boolean(body.ready));
      return NextResponse.json({ ok });
    }

    if (action === "shuffle") {
      const hostToken = cookieStore.get(names.host)?.value;
      if (!hostToken || !(await isPlatformRoomHost(code, hostToken))) {
        return NextResponse.json({ error: "Tylko osoba, która utworzyła pokój, może losować drużyny." }, { status: 403 });
      }

      const ok = await assignPlatformTeams(code, hostToken);
      if (!ok) {
        return NextResponse.json({ error: "Nie udało się podzielić drużyn." }, { status: 400 });
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "start") {
      const hostToken = cookieStore.get(names.host)?.value ?? null;
      const playerToken = cookieStore.get(names.player)?.value ?? null;
      const room = await lookupPlatformRoom(code);

      const wordGamePlayerCanStart =
        room?.game_slug === "zakrecone-haslo" && Boolean(playerToken);

      if (
        !wordGamePlayerCanStart &&
        (!hostToken || !(await isPlatformRoomHost(code, hostToken)))
      ) {
        return NextResponse.json({ error: "Tylko osoba, która utworzyła pokój, może rozpocząć grę." }, { status: 403 });
      }

      const startToken = wordGamePlayerCanStart ? playerToken! : hostToken!;
      const ok = await startPlatformRoom(code, startToken);
      if (!ok) {
        const latestRoom = await lookupPlatformRoom(code);
        if (latestRoom?.status === "active") {
          return NextResponse.json({ ok: true });
        }

        const message =
          room?.game_slug === "zakrecone-haslo"
            ? "Do startu potrzeba 3–12 graczy i wszyscy muszą być gotowi."
            : room?.game_slug === "pod-przykrywka"
              ? "Do startu potrzeba 6–14 graczy i wszyscy muszą być gotowi."
              : room?.game_slug === "akta-nocy"
                ? "Do startu Akt Nocy potrzeba 5–12 graczy i wszyscy muszą być gotowi."
                : room?.game_slug === "tylko-my"
                  ? "Do startu gry Tylko My potrzebne są dokładnie 2 osoby i obie muszą być gotowe."
                  : room?.game_slug === "va-banque"
                    ? "Do startu Licytacji potrzeba 2–8 graczy i wszyscy muszą być gotowi."
                    : room?.game_slug === "szyfr"
                      ? "Do startu Szyfru potrzeba 2–6 graczy i wszyscy muszą być gotowi."
                      : "Do startu potrzeba min. 4 graczy, wszyscy muszą być gotowi i mieć drużynę.";

        return NextResponse.json({ error: message }, { status: 400 });
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Nieznana akcja." }, { status: 400 });
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : "Nieznany błąd.";
    const message = rawMessage.includes("PartyPlay account already joined")
      ? "To konto zaGRAj jest już używane przez gracza w tym pokoju."
      : rawMessage.includes("Name already taken")
        ? "Ta nazwa jest już zajęta w tym pokoju."
      : rawMessage.includes("Room is full")
        ? "Pokój osiągnął maksymalną liczbę graczy dla tej gry."
        : rawMessage.includes("Name not allowed")
          ? NAME_NOT_ALLOWED
        : rawMessage.includes("Invalid name")
          ? "Wpisz imię od 1 do 20 znaków."
          : "Nie udało się wykonać tej akcji.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
