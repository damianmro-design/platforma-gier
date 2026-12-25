import { cleanRoomCode } from "@/lib/room-code.mjs";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getClpPlayMode, lookupPlatformRoom } from "@/lib/platform-db";
import GameClient from "./game-client";
import ClpGrasOverlay from "./gras-overlay";

type GamePageProps = {
  params: Promise<{ code: string }>;
};

export default async function CoLudziePowiedzaGamePage({ params }: GamePageProps) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  if (!code) notFound();
  const room = await lookupPlatformRoom(code);

  if (!room || room.game_slug !== "co-ludzie-powiedza") {
    notFound();
  }

  if (room.status === "lobby") {
    redirect(`/pokoj/${code}`);
  }

  const cookieStore = await cookies();
  const hostToken = cookieStore.get(`partyplay_host_${code}`)?.value;
  const playerToken = cookieStore.get(`partyplay_player_${code}`)?.value;

  if (!hostToken && !playerToken) {
    redirect(`/pokoj/${code}`);
  }

  const playMode = await getClpPlayMode(code).catch(() => "host" as const);
  // Bez prowadzącego twórca pokoju musi dołączyć jako gracz.
  if (playMode === "auto" && !playerToken) {
    redirect(`/pokoj/${code}`);
  }

  if (playMode === "auto") {
    return (
      <>
        <ClpGrasOverlay code={code} />
        <GameClient code={code} />
      </>
    );
  }

  return <GameClient code={code} />;
}
