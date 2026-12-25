import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import TvLobby from "@/components/tv/tv-lobby";
import { getAktaNocyRoomConfig, isPlatformRoomHost, lookupPlatformRoom } from "@/lib/platform-db";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import { findTvGame } from "@/lib/tv-games";
import { hostCookie, isUuid, joinQr, originFrom, pairingQr } from "@/lib/tv-room";

// Poczekalnia gier, w których telewizor pokazuje ekran prowadzącego, a prowadzący klika na telefonie.
export default async function TvRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  if (!code) notFound();

  const room = await lookupPlatformRoom(code);
  if (!room) redirect("/tv");
  if (room.game_slug === "zakrecone-haslo") redirect(`/ekran/zakrecone-haslo/${code}`);

  const aktaCase = room.game_slug === "akta-nocy" ? (await getAktaNocyRoomConfig(code))?.case_key : null;
  const game = findTvGame(room.game_slug, aktaCase);
  const hostToken = (await cookies()).get(hostCookie(code))?.value;
  // Ekran prowadzącego widzi tylko telewizor, który sam założył tę grę.
  if (!game || !isUuid(hostToken) || !(await isPlatformRoomHost(code, hostToken))) redirect("/tv/kod?blad=telewizor");

  const gameHref = `/gra/${room.game_slug}/${code}`;
  if (room.status !== "lobby") redirect(gameHref);

  const origin = originFrom(await headers());
  return (
    <TvLobby
      code={code}
      title={game.title}
      pairing={pairingQr(origin, code, hostToken)}
      join={joinQr(origin, code)}
      gameHref={gameHref}
      minPlayers={game.minPlayers}
      rules={game.rules}
    />
  );
}
