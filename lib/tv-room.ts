import "server-only";
import qrcode from "qrcode-generator";
import {
  approvePlatformRejoin,
  consumePlatformRejoin,
  listPlatformRejoinRequests,
  requestPlatformRejoin,
} from "@/lib/platform-db";
import { createRematchRoomServer } from "@/lib/platform-room-create";

// Telewizor zakłada pokój i pokazuje QR, którym telefon przejmuje rolę prowadzącego.
// W Zakręconym Haśle ten telefon trzyma też miejsca wszystkich graczy i wykonuje ich ruchy.

export const ZH_TV_MIN_PLAYERS = 3;
export const ZH_TV_MAX_PLAYERS = 12;

export const ROOM_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 12,
} as const;

export const hostCookie = (code: string) => `partyplay_host_${code}`;
export const tvCookie = (code: string) => `zagraj_tv_${code}`;
export const seatsCookie = (code: string) => `zagraj_seats_${code}`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export type QrShape = { path: string; size: number };

// Kod powstaje na naszym serwerze, bo zawiera klucz sterowania grą,
// którego nie wolno wysyłać do zewnętrznego generatora QR.
function qrShape(text: string): QrShape {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (qr.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`;
    }
  }
  return { path, size };
}

// Łączy telefon prowadzącego. Klucz jest po znaku #, więc nie trafia do adresu zapytania ani do logów.
export function pairingQr(origin: string, code: string, hostToken: string) {
  return qrShape(`${origin}/pilot/${code}#${hostToken}`);
}

// Zwykłe zaproszenie dla graczy, bez żadnego klucza.
export function joinQr(origin: string, code: string) {
  return qrShape(`${origin}/pokoj/${code}`);
}

export function originFrom(headers: Headers) {
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "www.zagraj.fun";
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(host);
  const protocol = headers.get("x-forwarded-proto")?.split(",")[0] ?? (local ? "http" : "https");
  return `${protocol}://${host}`;
}

// Tylko rewanż: pilot sprawdza wcześniej gospodarza i koniec poprzedniej gry.
export function createTvRoom() {
  return createRematchRoomServer("zakrecone-haslo");
}

export type Seats = Record<string, string>;

export function readSeats(raw: string | undefined): Seats {
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(([id, token]) => isUuid(id) && isUuid(token)),
    ) as Seats;
  } catch {
    return {};
  }
}

// Gdy prowadzący połączy inny telefon w trakcie gry, nowe urządzenie nie zna miejsc graczy.
// Prowadzący może je odzyskać tym samym mechanizmem, którym wpuszcza gracza z powrotem.
export async function recoverSeat(code: string, hostToken: string, playerId: string, displayName: string) {
  const request = await requestPlatformRejoin(code, displayName);
  if (!request) return null;
  const pending = await listPlatformRejoinRequests(code, hostToken);
  const match = pending.find((item) => item.player_id === playerId);
  if (!match || !(await approvePlatformRejoin(code, hostToken, match.request_id))) return null;
  const player = await consumePlatformRejoin(code, request.requestToken);
  return player?.id === playerId ? player.player_token : null;
}
