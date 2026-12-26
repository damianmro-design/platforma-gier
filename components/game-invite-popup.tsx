"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { getFriends } from "@/lib/friends-client";
import { inviteIsFresh, parseGameInvite } from "@/lib/game-invite.mjs";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { usePoll } from "@/lib/use-poll";
import { getInbox, markRead } from "@/lib/zagadaj-client";

type Invite = { message: number; conversation: string; name: string; avatar: string; game: string; code: string; at: string };
const DISMISSED = "zagraj:zaproszenia-pominiete";

function dismissed(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DISMISSED) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is number => typeof id === "number") : [];
  } catch {
    return [];
  }
}

/** Okienko „znajomy zaprasza Cię do gry” na całej stronie poza trwającą grą i ekranem TV. */
export default function GameInvitePopup() {
  const pathname = usePathname();
  const quiet = /^\/(gra|ekran|tv|pilot|komputer|admin|login|rejestracja|auth)(\/|$)/.test(pathname);
  const [user, setUser] = useState<string | null>(null);
  const [invite, setInvite] = useState<Invite | null>(null);
  // „Nie teraz” działa też wtedy, gdy przeglądarka nie pozwala zapisywać danych.
  const skipped = useRef(new Set<number>());

  useEffect(() => {
    const client = createPartyPlayAuthClient();
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user && !session.user.is_anonymous ? session.user.id : null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const check = useCallback(async () => {
    if (!user || quiet) return setInvite(null);
    const client = createPartyPlayAuthClient();
    try {
      const unread = await client.rpc("zagadaj_unread_count");
      if (unread.error) return;
      if (!Number(unread.data)) return setInvite(null);
      const old = new Set([...dismissed(), ...skipped.current]);
      const candidates = (await getInbox()).flatMap((row) => {
        const parsed = parseGameInvite(row.last_body);
        return parsed && row.unread_count > 0 && row.last_message_id && row.last_at && inviteIsFresh(row.last_at)
          && !old.has(row.last_message_id) && !window.location.pathname.toUpperCase().endsWith(`/${parsed.code}`)
          ? [{ row, parsed }] : [];
      });
      if (!candidates.length) return setInvite(null);

      // Wyskakuje tylko zaproszenie od znajomego z niewyciszonej rozmowy. Lista znajomych pomija zablokowanych.
      const [friends, mutes] = await Promise.all([getFriends(), client.from("zagadaj_mutes").select("conversation_id")]);
      const known = new Set(friends.map((friend) => friend.other_id));
      const muted = new Set((mutes.data ?? []).map((row) => row.conversation_id as string));
      for (const { row, parsed } of candidates) {
        if (!known.has(row.other_id) || muted.has(row.conversation_id)) continue;
        const response = await fetch(`/api/pokoj/${parsed.code}`, { cache: "no-store" });
        const room = response.ok ? (await response.json()) as { room?: { status?: string } } : null;
        if (room?.room?.status !== "lobby") continue;
        if (skipped.current.has(row.last_message_id!)) continue;
        return setInvite({
          message: row.last_message_id!, conversation: row.conversation_id, name: row.display_name,
          avatar: row.avatar ?? "avatar-01", at: row.last_at!, ...parsed,
        });
      }
      setInvite(null);
    } catch {
      // Następne sprawdzenie spróbuje ponownie.
    }
  }, [user, quiet]);
  usePoll(check, 15_000);

  function close() {
    if (!invite) return;
    skipped.current.add(invite.message);
    try { localStorage.setItem(DISMISSED, JSON.stringify([...dismissed(), invite.message].slice(-30))); } catch { /* tryb prywatny */ }
    setInvite(null);
  }

  async function join() {
    if (!invite) return;
    const { conversation, message, code } = invite;
    close();
    // Oznaczenie wiadomości nie może opóźnić wejścia do pokoju.
    await Promise.race([markRead(conversation, message).catch(() => {}), new Promise((done) => setTimeout(done, 800))]);
    window.location.assign(`/pokoj/${code}`);
  }

  if (!invite || quiet) return null;
  return (
    <aside role="alert" className="fixed inset-x-3 top-3 z-[110] mx-auto max-w-md rounded-3xl border border-violet-300/30 bg-[#140d2c] p-4 text-white shadow-2xl">
      <div className="flex items-center gap-3">
        <PartyPlayAvatar id={invite.avatar} size={48} />
        <p className="min-w-0 flex-1 text-sm leading-snug">
          <strong className="block truncate text-base">{invite.name}</strong>
          zaprasza Cię do gry <strong>{invite.game}</strong>
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={close} className="min-h-12 rounded-xl border border-white/15 px-4 text-sm font-black hover:bg-white/10">Nie teraz</button>
        <button type="button" onClick={() => void join()} className="min-h-12 rounded-xl bg-[#fbd84c] px-4 text-sm font-black text-[#14110a] hover:bg-[#ffe780]">Dołącz</button>
      </div>
    </aside>
  );
}
