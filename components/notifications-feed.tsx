"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { getReactionRewards } from "@/lib/zagraj-reaction-rewards";

type Notice = { id: number; kind: string; actor_name: string; created_at: string; read_at: string | null };
type Reward = { unlock_level: number; created_at: string; read_at: string | null };
type Contact = { other_id: string; display_name: string; relationship: string };
type Entry = { key: string; request?: { notice: number; id: string; name: string }; at: string; unread: boolean; icon: string; title: string; lines: string[]; href: string };

const PAGE = 30;
const DEMO = process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1";

function ago(at: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 60000));
  if (min < 1) return "przed chwilą";
  if (min < 60) return `${min} min temu`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h temu`;
  const d = Math.round(h / 24);
  return d === 1 ? "wczoraj" : d < 7 ? `${d} dni temu` : new Date(at).toLocaleDateString("pl-PL");
}

/**
 * Lista powiadomień: znajomi i nagrody razem, od najnowszych.
 * Pokazanie listy od razu oznacza wszystko jako przeczytane; nowe wpisy zostają podświetlone, dopóki lista jest otwarta.
 */
export default function NotificationsFeed({ user, older = false, onNavigate }: { user: string; older?: boolean; onNavigate?: () => void }) {
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [incoming, setIncoming] = useState<Contact[]>([]);
  const [answering, setAnswering] = useState(false);
  const [status, setStatus] = useState("");
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fresh = useRef(new Set<string>());
  const alive = useRef(true);
  const first = useRef(true);

  const load = useCallback(async () => {
    try {
      const client = createPartyPlayAuthClient();
      const { data: auth } = await client.auth.getUser();
      if (!alive.current) return;
      if (auth.user?.id !== user || auth.user.is_anonymous) throw Error();
      const [list, events, contacts] = await Promise.all([
        client.rpc("zagraj_notification_list", { p_limit: PAGE }),
        client.from("zagraj_reward_unlock_events").select("unlock_level,created_at,read_at").eq("user_id", user).order("unlock_level", { ascending: false }),
        client.rpc("zagraj_friend_list", { p_limit: 100, p_offset: 0 }),
      ]);
      if (!alive.current) return;
      if (list.error) throw list.error;
      const latest = (list.data ?? []) as Notice[];
      const won = (events.data ?? []) as Reward[];
      const unreadNotices = latest.filter((n) => !n.read_at);
      const unreadRewards = won.filter((r) => !r.read_at);
      unreadNotices.forEach((n) => fresh.current.add(`n${n.id}`));
      unreadRewards.forEach((r) => fresh.current.add(`r${r.unlock_level}`));
      setNotices((old) => {
        const last = latest[latest.length - 1]?.id;
        return [...latest, ...(latest.length === PAGE && old ? old.filter((n) => n.id < last) : [])];
      });
      setRewards(won);
      if (!contacts.error) setIncoming(((contacts.data ?? []) as Contact[]).filter((c) => c.relationship === "incoming"));
      // Przy odświeżaniu nie ruszamy „Wczytaj starsze”, chyba że to pierwsze wczytanie.
      if (first.current || latest.length < PAGE) setMore(latest.length === PAGE);
      first.current = false;
      setError("");

      if (unreadNotices.length || unreadRewards.length) {
        await Promise.all([
          unreadNotices.length ? client.rpc("zagraj_notification_read_all", { p_through: latest[0].id }) : null,
          ...unreadRewards.map((r) => client.rpc("zagraj_read_reward_unlock", { p_level: r.unlock_level })),
        ]);
        window.dispatchEvent(new Event("zagraj-notifications-changed"));
      }
    } catch {
      if (alive.current) setError("Nie udało się pobrać powiadomień.");
    }
  }, [user]);

  useEffect(() => {
    alive.current = true;
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    refresh();
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => { alive.current = false; clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [load]);

  async function answer(request: NonNullable<Entry["request"]>, action: "accept" | "remove") {
    if (answering) return;
    setAnswering(true);
    setStatus("");
    setError("");
    try {
      const { error: failed } = await createPartyPlayAuthClient().rpc("zagraj_friend_action", { p_other: request.id, p_action: action });
      if (failed) throw failed;
      window.dispatchEvent(new Event("zagraj-friends-changed"));
      window.dispatchEvent(new Event("zagraj-notifications-changed"));
      if (!alive.current) return;
      setNotices((old) => old?.filter((n) => n.id !== request.notice) ?? old);
      setIncoming((old) => old.filter((c) => c.other_id !== request.id));
      setStatus(action === "accept" ? `${request.name} i Ty jesteście teraz znajomymi.` : `Zaproszenie od ${request.name} odrzucone.`);
    } catch {
      if (!alive.current) return;
      setError("Nie udało się odpowiedzieć na zaproszenie. Spróbuj ponownie.");
      void load();
    } finally {
      if (alive.current) setAnswering(false);
    }
  }

  // Lista powiadomień nie podaje id gracza, więc zaproszenie dobieramy po nazwie.
  // Gdy dwa zaproszenia mają tę samą nazwę, nie zgadujemy i odsyłamy do listy otrzymanych.
  function requestFor(n: Notice) {
    if (n.kind !== "friend_request") return undefined;
    const same = incoming.filter((c) => c.display_name === n.actor_name);
    return same.length === 1 ? { notice: n.id, id: same[0].other_id, name: n.actor_name } : undefined;
  }

  async function loadOlder() {
    if (busy || !notices?.length) return;
    setBusy(true);
    try {
      const { data, error: failed } = await createPartyPlayAuthClient().rpc("zagraj_notification_list", { p_before: notices[notices.length - 1].id, p_limit: PAGE });
      if (failed) throw failed;
      const next = (data ?? []) as Notice[];
      if (!alive.current) return;
      setNotices((old) => [...(old ?? []), ...next.filter((n) => !old?.some((o) => o.id === n.id))]);
      setMore(next.length === PAGE);
    } catch {
      if (alive.current) setError("Nie udało się wczytać starszych powiadomień.");
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  if (notices === null) return <p role="status" className="px-3 py-6 text-center text-sm text-zinc-400">{error || "Ładowanie…"}</p>;

  const entries: Entry[] = [
    ...notices.map((n) => { const request = requestFor(n); return {
      request,
      key: `n${n.id}`,
      at: n.created_at,
      unread: fresh.current.has(`n${n.id}`),
      icon: n.kind === "friend_request" ? "👋" : "🤝",
      title: n.kind === "friend_request" ? `${n.actor_name} zaprasza Cię do znajomych` : `${n.actor_name} przyjmuje Twoje zaproszenie`,
      lines: [],
      href: request ? "/gracz/" + encodeURIComponent(request.id) : n.kind === "friend_request" ? "/wiadomosci?znajomi=otrzymane" : "/wiadomosci?znajomi=lista",
    }; }),
    ...rewards.map((r) => ({
      key: `r${r.unlock_level}`,
      at: r.created_at,
      unread: fresh.current.has(`r${r.unlock_level}`),
      icon: "🎁",
      title: `Osiągnięto poziom ${r.unlock_level}!`,
      lines: getReactionRewards(r.unlock_level).filter((x) => x.unlockLevel === r.unlock_level).map((x) => `${x.emoji} Nowa reakcja: ${x.label}`),
      href: DEMO ? "/wiadomosci" : "/profil",
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div>
      {error && <p role="alert" className="px-3 py-2 text-xs text-amber-200">{error}</p>}
      {status && <p role="status" className="px-3 py-2 text-sm font-bold text-emerald-300">{status}</p>}
      {entries.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-zinc-400">Nie masz jeszcze powiadomień.</p>
      ) : (
        <ul className="space-y-1">
          {entries.map((e) => (
            <li key={e.key} className={`rounded-2xl ${e.unread ? "bg-violet-500/20" : ""}`}>
              <Link href={e.href} onClick={onNavigate} className="flex items-start gap-3 rounded-2xl px-3 py-2.5 text-white transition hover:bg-white/[.08]">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[.07] text-xl">{e.icon}</span>
                <span className="min-w-0 flex-1 whitespace-normal text-left">
                  <span className="block break-words text-sm font-bold leading-snug">{e.title}</span>
                  {e.lines.map((l) => <span key={l} className="block text-xs font-medium text-zinc-300">{l}</span>)}
                  <time dateTime={e.at} className="block text-xs font-medium text-zinc-400">{ago(e.at)}</time>
                </span>
                {e.unread && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-cyan-400"><span className="sr-only">Nowe</span></span>}
              </Link>
              {e.request && (
                <div className="flex gap-2 pb-3 pl-16 pr-3">
                  <button type="button" disabled={answering} onClick={() => void answer(e.request!, "accept")} aria-label={`Akceptuj zaproszenie od ${e.request.name}`} className="min-h-10 flex-1 rounded-full bg-violet-600 px-4 text-sm font-bold text-white hover:bg-violet-500 disabled:opacity-50">Akceptuj</button>
                  <button type="button" disabled={answering} onClick={() => void answer(e.request!, "remove")} aria-label={`Odrzuć zaproszenie od ${e.request.name}`} className="min-h-10 flex-1 rounded-full bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/15 disabled:opacity-50">Odrzuć</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {older && more && <button type="button" disabled={busy} onClick={() => void loadOlder()} className="mt-3 w-full rounded-xl border border-white/10 bg-white/[.04] py-2.5 text-sm font-black text-zinc-200">{busy ? "Wczytuję…" : "Wczytaj starsze"}</button>}
    </div>
  );
}
