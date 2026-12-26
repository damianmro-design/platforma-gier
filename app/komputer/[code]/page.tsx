import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import { isPlatformRoomHost, lookupPlatformRoom } from "@/lib/platform-db";
import { hostCookie, isUuid } from "@/lib/tv-room";
import TvScreen from "../../ekran/zakrecone-haslo/[code]/tv-screen";
import PilotClient from "../../pilot/[code]/pilot-client";

export const metadata: Metadata = { title: "Zakręcone Hasło na komputerze | zaGRAj", robots: { index: false, follow: false } };

const PANEL = 400;

// Jeden komputer: plansza po lewej (na telewizorze po podłączeniu laptopa), sterowanie prowadzącego po prawej.
export default async function ComputerGamePage({ params }: { params: Promise<{ code: string }> }) {
  const code = cleanRoomCode((await params).code);
  if (!code) notFound();
  const room = await lookupPlatformRoom(code);
  if (!room || room.game_slug !== "zakrecone-haslo") notFound();

  const hostToken = (await cookies()).get(hostCookie(code))?.value;
  if (!isUuid(hostToken) || !(await isPlatformRoomHost(code, hostToken))) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#170b36] px-6 text-center text-white">
        <div>
          <h1 className="text-3xl font-black">Ta gra działa tylko na komputerze, który ją założył</h1>
          <Link href="/gry/zakrecone-haslo" className="mt-6 inline-block rounded-2xl bg-violet-500 px-6 py-3 font-black">Zacznij nową grę</Link>
        </div>
      </main>
    );
  }

  return (
    <>
      <TvScreen code={code} pairing={null} local rightInset={PANEL} />
      <aside
        className="fixed inset-y-0 right-0 z-[60] overflow-y-auto border-l border-white/10 bg-[#170b36]"
        style={{ width: PANEL }}
        aria-label="Sterowanie prowadzącego"
      >
        <PilotClient code={code} showCode={false} embedded />
      </aside>
    </>
  );
}
