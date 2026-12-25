import { cleanRoomCode } from "@/lib/room-code.mjs";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAktaNocyRoomConfig, lookupPlatformRoom } from "@/lib/platform-db";
import GameClient from "./game-client";
import OstatniKursClient from "./ostatni-kurs-client";

type RoomPageProps = {
  params: Promise<{ code: string }>;
};

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const code = cleanRoomCode((await params).code);
  return {
    title: `Akta Nocy${code ? ` · pokój ${code}` : ""} | zaGRAj`,
    robots: { index: false, follow: false },
  };
}

export default async function AktaNocyRoomPage({ params }: RoomPageProps) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  if (!code) notFound();
  const [room, config] = await Promise.all([
    lookupPlatformRoom(code),
    getAktaNocyRoomConfig(code),
  ]);

  if (!room || room.game_slug !== "akta-nocy") {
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

  // Apartament 214 bez prowadzącego: twórca pokoju musi dołączyć jako gracz.
  if (config?.case_key !== "ostatni-kurs" && config?.play_mode === "auto" && !playerToken) {
    redirect(`/pokoj/${code}`);
  }

  if (config?.case_key === "ostatni-kurs") {
    return <OstatniKursClient code={code} />;
  }

  return <GameClient code={code} />;
}
