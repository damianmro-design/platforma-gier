"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { configureAktaNocyRoom, configureClpRoom, lookupPlatformRoom } from "@/lib/platform-db";
import { ReferralHostAccessError, starterConfirmFrom, type StarterConfirm } from "@/lib/referral-host-access";
import { createPlatformRoomServer } from "@/lib/platform-room-create";
import { cleanClpMode, cleanClpPack } from "@/lib/co-wy-na-to-packs";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import { TV_GAMES } from "@/lib/tv-games";
import { ROOM_COOKIE_OPTIONS, hostCookie, tvCookie } from "@/lib/tv-room";

export async function startTvGame(formData: FormData): Promise<StarterConfirm | void> {
  const game = TV_GAMES.find((item) => item.key === String(formData.get("game") ?? ""));
  if (!game) redirect("/tv");

  let room;
  try {
    room = await createPlatformRoomServer(game.slug, String(formData.get("accessToken") ?? ""), formData.get("confirmStarter") === "1");
    if (game.slug === "co-ludzie-powiedza" && !(await configureClpRoom(room.code, room.host_token, cleanClpPack(null), cleanClpMode(null)))) {
      throw new Error("Nie udało się wylosować pytań.");
    }
    if (game.aktaCase && !(await configureAktaNocyRoom(room.code, room.host_token, game.aktaCase, "host"))) {
      throw new Error("Nie udało się skonfigurować sprawy Akta Nocy.");
    }
  } catch (error) {
    const confirm = starterConfirmFrom(error);
    if (confirm) return confirm;
    redirect(`/tv?blad=${error instanceof ReferralHostAccessError ? error.reason : "1"}`);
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

// Prowadzący zaczyna na telefonie, a telewizor dołącza kodem.
export async function startOnePhoneGame(formData?: FormData): Promise<StarterConfirm | void> {
  let room;
  try {
    room = await createPlatformRoomServer("zakrecone-haslo", String(formData?.get("accessToken") ?? ""), formData?.get("confirmStarter") === "1");
  } catch (error) {
    const confirm = starterConfirmFrom(error);
    if (confirm) return confirm;
    redirect(`/gry/zakrecone-haslo?roomError=${error instanceof ReferralHostAccessError ? error.reason : "create-failed"}`);
  }
  (await cookies()).set(hostCookie(room.code), room.host_token, ROOM_COOKIE_OPTIONS);
  redirect(`/pilot/${room.code}?kod=1`);
}

// Jeden komputer (np. laptop podłączony do telewizora): plansza i sterowanie na tym samym ekranie.
export async function startComputerGame(formData?: FormData): Promise<StarterConfirm | void> {
  let room;
  try {
    room = await createPlatformRoomServer("zakrecone-haslo", String(formData?.get("accessToken") ?? ""), formData?.get("confirmStarter") === "1");
  } catch (error) {
    const confirm = starterConfirmFrom(error);
    if (confirm) return confirm;
    redirect(`/gry/zakrecone-haslo?roomError=${error instanceof ReferralHostAccessError ? error.reason : "create-failed"}`);
  }
  const cookieStore = await cookies();
  cookieStore.set(hostCookie(room.code), room.host_token, ROOM_COOKIE_OPTIONS);
  cookieStore.set(tvCookie(room.code), "1", ROOM_COOKIE_OPTIONS);
  redirect(`/komputer/${room.code}`);
}
