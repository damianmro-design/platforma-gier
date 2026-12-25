import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { PARTYPLAY_AVATARS } from "@/lib/partyplay-avatars";
import {
  getZhState,
  isPlatformRoomHost,
  joinPlatformRoom,
  listPlatformLobby,
  lookupPlatformRoom,
  nextZhRound,
  setPlatformPlayerReady,
  spinZh,
  startPlatformRoom,
  submitZhLetter,
  submitZhSolve,
  submitZhVowel,
} from "@/lib/platform-db";
import { readJsonObjectLimited } from "@/lib/request-guards.mjs";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import { zhMessageFor } from "@/lib/zakrecone-haslo-messages";
import { checkPlayerNames } from "@/lib/zakrecone-haslo-names.mjs";
import {
  ROOM_COOKIE_OPTIONS,
  ZH_TV_MAX_PLAYERS,
  ZH_TV_MIN_PLAYERS,
  createTvRoom,
  hostCookie,
  isUuid,
  originFrom,
  pairingQr,
  readSeats,
  recoverSeat,
  seatsCookie,
  tvCookie,
} from "@/lib/tv-room";

type RouteContext = { params: Promise<{ code: string }> };

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function readRoom(code: string) {
  const room = code ? await lookupPlatformRoom(code) : null;
  return room?.game_slug === "zakrecone-haslo" ? room : null;
}

// Ten sam stan czyta telewizor i telefon prowadzącego. Oba mają klucz pokoju w ciasteczku.
export async function GET(_request: Request, context: RouteContext) {
  const code = cleanRoomCode((await context.params).code);
  const hostToken = (await cookies()).get(hostCookie(code))?.value;
  if (!code) return fail("Nieprawidłowy kod gry.", 404);
  if (!isUuid(hostToken)) return fail("Zeskanuj kod QR z telewizora.", 401);

  const [room, isHost, game] = await Promise.all([
    readRoom(code),
    isPlatformRoomHost(code, hostToken),
    getZhState(code),
  ]);
  if (!room) return fail("Ta gra już wygasła.", 404);
  if (!isHost) return fail("Zeskanuj kod QR z telewizora.", 401);

  return NextResponse.json({ status: room.status, game });
}

export async function POST(request: Request, context: RouteContext) {
  const code = cleanRoomCode((await context.params).code);
  if (!code) return fail("Nieprawidłowy kod gry.", 404);
  const parsed = await readJsonObjectLimited(request);
  if (!parsed.ok) return fail(parsed.error, parsed.status);
  const body = parsed.body;
  const action = String(body.action ?? "");
  const cookieStore = await cookies();

  try {
    if (action === "pair") {
      const key = body.key;
      const room = await lookupPlatformRoom(code);
      if (!room || !isUuid(key) || !(await isPlatformRoomHost(code, key))) {
        return fail("Ten kod QR jest nieaktualny. Zeskanuj ten, który widać teraz na telewizorze.", 403);
      }
      const response = NextResponse.json({ ok: true, gameSlug: room.game_slug });
      response.cookies.set(hostCookie(code), key, ROOM_COOKIE_OPTIONS);
      return response;
    }

    const hostToken = cookieStore.get(hostCookie(code))?.value;
    if (!isUuid(hostToken) || !(await isPlatformRoomHost(code, hostToken))) {
      return fail("Zeskanuj kod QR z telewizora.", 401);
    }

    // Telewizor po finale przygotowuje kolejną grę, żeby nikt nie musiał wstawać z kanapy.
    if (action === "rematch") {
      const game = await getZhState(code);
      if (!cookieStore.get(tvCookie(code)) || game?.mode !== "game_over") {
        return fail("Najpierw dokończcie tę grę.", 409);
      }
      const room = await createTvRoom();
      const response = NextResponse.json({
        code: room.code,
        qr: pairingQr(originFrom(request.headers), room.code, room.host_token),
      });
      response.cookies.set(hostCookie(room.code), room.host_token, ROOM_COOKIE_OPTIONS);
      response.cookies.set(tvCookie(room.code), "1", ROOM_COOKIE_OPTIONS);
      return response;
    }

    const seats = readSeats(cookieStore.get(seatsCookie(code))?.value);
    const withSeats = (response: NextResponse) => {
      response.cookies.set(seatsCookie(code), JSON.stringify(seats), ROOM_COOKIE_OPTIONS);
      return response;
    };

    if (action === "start") {
      const checked = checkPlayerNames(body.names, ZH_TV_MIN_PLAYERS, ZH_TV_MAX_PLAYERS);
      if (!checked.ok) return fail(checked.error);

      const room = await readRoom(code);
      if (room?.status === "active") return NextResponse.json({ ok: true });
      if ((await listPlatformLobby(code)).length > 0) {
        return fail("Coś przerwało start tej gry. Otwórz na telewizorze zagraj.fun/tv i zeskanuj nowy kod.", 409);
      }

      // Kolejność dołączania wyznacza kolejność ruchów, dlatego gracze wchodzą po kolei.
      for (const [index, name] of checked.names.entries()) {
        const avatar = PARTYPLAY_AVATARS[index % PARTYPLAY_AVATARS.length].id;
        const player = await joinPlatformRoom(code, name, avatar);
        seats[player.id] = player.player_token;
      }
      await Promise.all(Object.values(seats).map((token) => setPlatformPlayerReady(code, token, true)));
      if (!(await startPlatformRoom(code, hostToken))) {
        return fail("Nie udało się rozpocząć gry. Otwórz na telewizorze zagraj.fun/tv i zeskanuj nowy kod.", 409);
      }
      return withSeats(NextResponse.json({ ok: true }));
    }

    if (action === "next") {
      return NextResponse.json({ ok: true, phase: await nextZhRound(code, hostToken) });
    }

    if (!["spin", "letter", "vowel", "solve"].includes(action)) return fail("Nieznana akcja.");

    const game = await getZhState(code);
    const active = game?.players.find((player) => player.id === game.activePlayerId);
    if (!game || !active) return fail("Gra jeszcze się nie zaczęła.", 409);
    // Chroni przed ruchem za następną osobę, gdy ktoś kliknie dwa razy.
    if (body.playerId !== active.id) return fail(`Teraz gra ${active.displayName}.`, 409);

    if (!seats[active.id]) {
      const token = await recoverSeat(code, hostToken, active.id, active.displayName);
      if (!token) return fail("Nie udało się przejąć sterowania. Spróbuj jeszcze raz.", 409);
      seats[active.id] = token;
    }
    const token = seats[active.id];
    const letter = String(body.letter ?? "").trim().toUpperCase();

    if (action === "spin") await spinZh(code, token);
    if (action === "letter") await submitZhLetter(code, token, letter);
    if (action === "vowel") await submitZhVowel(code, token, letter);
    if (action === "solve") {
      const guess = String(body.guess ?? "").trim().slice(0, 120);
      if (!guess) return fail("Wpisz całe hasło.");
      await submitZhSolve(code, token, guess);
    }
    return withSeats(NextResponse.json({ ok: true }));
  } catch (error) {
    return fail(zhMessageFor(error));
  }
}
