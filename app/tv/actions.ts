"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { configureAktaNocyRoom, configureClpRoom, lookupPlatformRoom } from "@/lib/platform-db";
import { createPlatformRoomServer } from "@/lib/platform-room-create";
import { cleanClpMode, cleanClpPack } from "@/lib/co-wy-na-to-packs";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import { TV_GAMES } from "@/lib/tv-games";
import { setZhRoomPhrases } from "@/lib/room-extras-db";
import { MAX_PHRASES, parseCustomPhrases } from "@/lib/wlasne-hasla";
import { ROOM_COOKIE_OPTIONS, hostCookie, tvCookie } from "@/lib/tv-room";

export async function startTvGame(formData: FormData) {
  const game = TV_GAMES.find((item) => item.key === String(formData.get("game") ?? ""));
  if (!game) redirect("/tv");

  let room;
  try {
    room = await createPlatformRoomServer(game.slug);
    if (game.slug === "co-ludzie-powiedza" && !(await configureClpRoom(room.code, room.host_token, cleanClpPack(null), cleanClpMode(null)))) {
      throw new Error("Nie udało się wylosować pytań.");
    }
    if (game.aktaCase && !(await configureAktaNocyRoom(room.code, room.host_token, game.aktaCase, "host"))) {
      throw new Error("Nie udało się skonfigurować sprawy Akta Nocy.");
    }
  } catch {
    redirect("/tv?blad=1");
  }

  const cookieStore = await cookies();
  cookieStore.set(hostCookie(room.code), room.host_token, ROOM_COOKIE_OPTIONS);
  cookieStore.set(tvCookie(room.code), "1", ROOM_COOKIE_OPTIONS);
  redirect(game.slug === "zakrecone-haslo" ? `/ekran/zakrecone-haslo/${room.code}` : `/ekran/gra/${room.code}`);
}

export async function openTvCode(formData: FormData) {
  const code = cleanRoomCode(formData.get("code"));
  let room = null;
  try {
    room = code ? await lookupPlatformRoom(code) : null;
  } catch {
    redirect("/tv/kod?blad=polaczenie");
  }
  // Zasięg nie ma pokoju w bazie: jego telewizor sam pyta telefon o grę z tym kodem i w razie braku wraca tu z błędem.
  if (!room && code.length === 4) redirect(`https://zasieg.zagraj.fun/?view=screen&tv=1&kod=${code}`);
  if (!room) redirect("/tv/kod?blad=kod");
  redirect(room.game_slug === "zakrecone-haslo" ? `/ekran/zakrecone-haslo/${code}` : `/ekran/gra/${code}`);
}

// Pokój Zakręconego Hasła. Formularz „Własne hasła” dokłada do niego hasła ekipy, zwykłe przyciski nie wysyłają nic.
async function createWordGameRoom(formData: FormData) {
  const values = formData.getAll("haslo").slice(0, MAX_PHRASES);
  const custom = values.length ? parseCustomPhrases(formData.get("temat"), values) : null;
  if (custom && "error" in custom) throw new Error(custom.error);
  const room = await createPlatformRoomServer("zakrecone-haslo");
  if (custom) await setZhRoomPhrases(room.code, room.host_token, custom);
  return room;
}

// Prowadzący zaczyna na telefonie, a telewizor dołącza kodem.
export async function startOnePhoneGame(formData: FormData) {
  let room;
  try {
    room = await createWordGameRoom(formData);
  } catch {
    redirect("/gry/zakrecone-haslo?roomError=create-failed");
  }
  (await cookies()).set(hostCookie(room.code), room.host_token, ROOM_COOKIE_OPTIONS);
  redirect(`/pilot/${room.code}?kod=1`);
}

// Jeden komputer (np. laptop podłączony do telewizora): plansza i sterowanie na tym samym ekranie.
export async function startComputerGame(formData: FormData) {
  let room;
  try {
    room = await createWordGameRoom(formData);
  } catch {
    redirect("/gry/zakrecone-haslo?roomError=create-failed");
  }
  const cookieStore = await cookies();
  cookieStore.set(hostCookie(room.code), room.host_token, ROOM_COOKIE_OPTIONS);
  cookieStore.set(tvCookie(room.code), "1", ROOM_COOKIE_OPTIONS);
  redirect(`/komputer/${room.code}`);
}
