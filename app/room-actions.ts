"use server";

import { cleanRoomCode } from "@/lib/room-code.mjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  configureAktaNocyRoom,
  configureClpPlayMode,
  configureClpRoom,
  configurePpRoom,
  lookupPlatformRoom,
  type PlatformRoom,
} from "@/lib/platform-db";
import { ReferralHostAccessError, starterConfirmFrom, type StarterConfirm } from "@/lib/referral-host-access";
import { createPlatformRoomServer } from "@/lib/platform-room-create";
import { cleanClpMode, cleanClpPack } from "@/lib/co-wy-na-to-packs";
import { gamePagePath } from "@/lib/game-paths";

const ALLOWED_GAMES = new Set(["co-ludzie-powiedza", "zakrecone-haslo", "pod-przykrywka", "akta-nocy", "tylko-my", "va-banque", "szyfr"]);

export async function createRoom(formData: FormData): Promise<StarterConfirm | void> {
  const gameSlug = String(formData.get("gameSlug") ?? "").trim();

  if (!ALLOWED_GAMES.has(gameSlug)) {
    redirect("/?roomError=unsupported-game");
  }

  let room;

  try {
    room = await createPlatformRoomServer(gameSlug, typeof formData.get("accessToken") === "string" ? String(formData.get("accessToken")) : undefined, formData.get("confirmStarter") === "1");

    if (gameSlug === "co-ludzie-powiedza") {
      const configured = await configureClpRoom(
        room.code,
        room.host_token,
        cleanClpPack(formData.get("clpPack")),
        cleanClpMode(formData.get("clpMode")),
      );
      if (!configured) throw new Error("Nie udało się wylosować pytań.");
      if (String(formData.get("clpPlay") ?? "host").trim() === "auto") {
        const auto = await configureClpPlayMode(room.code, room.host_token, "auto");
        if (!auto) throw new Error("Nie udało się ustawić gry bez prowadzącego.");
      }
    }

    if (gameSlug === "pod-przykrywka") {
      const ppMode = String(formData.get("ppMode") ?? "host").trim() === "auto" ? "auto" : "host";
      if (ppMode === "auto") {
        const configured = await configurePpRoom(room.code, room.host_token, "auto");
        if (!configured) throw new Error("Nie udało się ustawić trybu bez prowadzącego.");
      }
    }

    if (gameSlug === "akta-nocy") {
      const rawCase = String(formData.get("aktaCase") ?? "apartament-214").trim();
      const rawMode = String(formData.get("aktaMode") ?? "host").trim();
      const caseKey = rawCase === "ostatni-kurs" ? "ostatni-kurs" : "apartament-214";
      const playMode = rawMode === "auto" ? "auto" : "host";

      const configured = await configureAktaNocyRoom(
        room.code,
        room.host_token,
        caseKey,
        playMode,
      );

      if (!configured) {
        throw new Error("Nie udało się skonfigurować sprawy Akta Nocy.");
      }
    }
  } catch (error) {
    const confirm = starterConfirmFrom(error);
    if (confirm) return confirm;
    redirect(`${gamePagePath(gameSlug)}?roomError=${error instanceof ReferralHostAccessError ? error.reason : "create-failed"}`);
  }

  const cookieStore = await cookies();
  cookieStore.set(`partyplay_host_${room.code}`, room.host_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  redirect(`/pokoj/${room.code}`);
}

export async function joinRoom(formData: FormData) {
  const code = cleanRoomCode(formData.get("roomCode"));
  const rawReturnPath = String(formData.get("returnPath") ?? "").trim();
  const returnPath = ["/gry/tylko-my", "/gry/licytacja", "/gry/szyfr"].includes(rawReturnPath)
    ? rawReturnPath
    : "/";

  const errorTarget = (error: string, extra = "") =>
    `${returnPath}?roomError=${error}${extra}#dolacz`;

  if (!code) {
    redirect(errorTarget("invalid-code"));
  }

  let room: PlatformRoom | null;

  try {
    room = await lookupPlatformRoom(code);
  } catch {
    redirect(errorTarget("lookup-failed"));
  }

  if (!room) {
    redirect(errorTarget("not-found", `&code=${encodeURIComponent(code)}`));
  }

  redirect(`/pokoj/${room.code}`);
}
