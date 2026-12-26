"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { getFriends, getFriendsOnline, type Friend } from "@/lib/friends-client";
import { gameInviteText } from "@/lib/game-invite.mjs";
import { usePoll } from "@/lib/use-poll";
import { openChat, sendMessage } from "@/lib/zagadaj-client";

type Sent = "sending" | "sent" | "failed";

/** Lista znajomych w poczekalni. Zaproszenie przychodzi jako wiadomość i jako okienko „Dołącz”. */
export default function InviteFriends({ code, gameSlug, signedIn }: { code: string; gameSlug: string; signedIn: boolean }) {
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [online, setOnline] = useState<Set<string> | null>(null);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState<Record<string, Sent>>({});
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!signedIn) return;
    try {
      const [list, active] = await Promise.all([getFriends(), getFriendsOnline()]);
      setFriends(list);
      setOnline(active);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [signedIn]);
  usePoll(load, 30_000);

  // Po chwili można zaprosić ponownie, np. gdy ktoś przegapił okienko.
  useEffect(() => {
    if (!Object.values(sent).includes("sent")) return;
    const timer = window.setTimeout(() => setSent((old) => Object.fromEntries(Object.entries(old).filter(([, value]) => value !== "sent"))), 60_000);
    return () => window.clearTimeout(timer);
  }, [sent]);

  async function invite(friend: Friend) {
    setSent((old) => ({ ...old, [friend.other_id]: "sending" }));
    setNotice("");
    try {
      const conversation = await openChat(friend.other_id);
      await sendMessage(conversation, gameInviteText(gameSlug, code, window.location.origin));
      setSent((old) => ({ ...old, [friend.other_id]: "sent" }));
      setNotice(`Zaproszenie dla gracza ${friend.display_name} wysłane.`);
    } catch (error) {
      const reason = (error as { reason?: string }).reason;
      setSent((old) => ({ ...old, [friend.other_id]: "failed" }));
      setNotice(
        reason === "rate" ? "Wysyłasz zaproszenia za szybko. Odczekaj chwilę."
          : reason === "denied" ? `${friend.display_name} nie przyjmuje teraz wiadomości. Wyślij link w inny sposób.`
            : "Nie udało się wysłać zaproszenia. Spróbuj ponownie.",
      );
    }
  }

  const sorted = [...(friends ?? [])].sort((a, b) => Number(online?.has(b.other_id) ?? false) - Number(online?.has(a.other_id) ?? false));

  return (
    <section className="host-controls" aria-labelledby="zapros-znajomych">
      <div className="col-span-full min-w-0">
        <span className="lobby-label">GRAJCIE NA ODLEGŁOŚĆ</span>
        <h3 id="zapros-znajomych">Zaproś znajomych z zaGRAj</h3>
        {!signedIn ? (
          <p className="mt-3 text-sm text-zinc-300">
            <Link href={`/login?next=/pokoj/${code}`} className="font-black text-violet-300">Zaloguj się</Link>, żeby zapraszać znajomych jednym kliknięciem. Link do pokoju możesz wysłać bez konta.
          </p>
        ) : failed && !friends ? (
          <p role="alert" className="mt-3 text-sm text-amber-200">Nie udało się pobrać znajomych. <button type="button" onClick={() => void load()} className="font-black underline">Spróbuj ponownie</button></p>
        ) : !friends ? (
          <p className="mt-3 text-sm text-zinc-400">Ładowanie znajomych…</p>
        ) : friends.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-300">Nie masz jeszcze znajomych w zaGRAj. Wyślij link do pokoju albo <Link href="/wiadomosci" className="font-black text-violet-300">znajdź graczy</Link>.</p>
        ) : (
          <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {sorted.map((friend) => {
              const state = sent[friend.other_id];
              const active = online?.has(friend.other_id) ?? false;
              return (
                <li key={friend.other_id} className="flex min-h-14 items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-white/5">
                  <span className="relative shrink-0">
                    <PartyPlayAvatar id={friend.avatar ?? "avatar-01"} size={40} />
                    {active && <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#0c0f1c] bg-green-500" />}
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <strong className="block truncate text-sm leading-tight">{friend.display_name}</strong>
                    {active && <small className="block whitespace-nowrap text-xs leading-tight text-green-300">Online teraz</small>}
                  </span>
                  <button
                    type="button"
                    disabled={state === "sending" || state === "sent"}
                    onClick={() => void invite(friend)}
                    aria-label={`Zaproś do gry: ${friend.display_name}`}
                    className="min-h-11 shrink-0 rounded-xl bg-violet-600 px-4 text-xs font-black text-white transition hover:bg-violet-500 disabled:bg-white/10 disabled:text-zinc-300"
                  >
                    {state === "sending" ? "Wysyłam…" : state === "sent" ? "✓ Zaproszono" : state === "failed" ? "Ponów" : "Zaproś"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {signedIn && online && <p className="mt-3 text-xs text-zinc-400">Znajomi widzą, kiedy jesteś online. Możesz to ukryć w <Link href="/wiadomosci" className="font-bold text-violet-300">ustawieniach czatu</Link>.</p>}
        <p role="status" className="mt-2 min-h-5 text-xs text-zinc-300">{notice}</p>
      </div>
    </section>
  );
}
