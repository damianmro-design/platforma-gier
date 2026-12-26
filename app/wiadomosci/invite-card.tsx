"use client";
import Link from "next/link";
import { inviteIsFresh, parseGameInvite } from "@/lib/game-invite.mjs";

/** Zaproszenie do gry w rozmowie: przycisk zamiast gołego adresu. */
export default function InviteCard({ body, at }: { body: string; at: string }) {
  const invite = parseGameInvite(body);
  if (!invite) return <>{body}</>;
  return (
    <span className="block">
      <strong className="block">🎮 Zaproszenie do gry {invite.game}</strong>
      {inviteIsFresh(at)
        ? <Link href={`/pokoj/${invite.code}`} className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-[#fbd84c] px-4 text-sm font-black text-[#14110a]!">Dołącz do gry</Link>
        : <span className="mt-1 block text-sm opacity-80">To zaproszenie wygasło.</span>}
    </span>
  );
}
