import { cleanRoomCode } from "@/lib/room-code.mjs";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { isPlatformRoomHost, lookupPlatformRoom } from "@/lib/platform-db";
import { hostCookie, isUuid, joinQr, originFrom, pairingQr, tvCookie } from "@/lib/tv-room";
import TvScreen from "./tv-screen";

type DisplayPageProps = {
  params: Promise<{ code: string }>;
};

export default async function ZakreconeHasloDisplayPage({ params }: DisplayPageProps) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  if (!code) notFound();

  const room = await lookupPlatformRoom(code);
  if (!room || room.game_slug !== "zakrecone-haslo") notFound();

  // Tylko telewizor, który sam założył grę, pokazuje kod przejęcia sterowania.
  const cookieStore = await cookies();
  const hostToken = cookieStore.get(hostCookie(code))?.value;
  const ownsRoom = Boolean(cookieStore.get(tvCookie(code))) && isUuid(hostToken) && (await isPlatformRoomHost(code, hostToken));
  const origin = originFrom(await headers());

  return <TvScreen code={code} pairing={ownsRoom ? pairingQr(origin, code, hostToken) : null} join={joinQr(origin, code)} />;
}
