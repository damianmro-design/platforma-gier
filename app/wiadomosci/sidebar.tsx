"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import FramedAvatar from "@/components/framed-avatar";
import GrasAvatar from "@/components/gras-avatar";
import { getInbox, searchPlayers, type InboxItem, type ChatPlayer } from "@/lib/zagadaj-client";
import PlayerPreview from "./player-preview";
import Friends, { type Relation } from "./friends";
import ChatSettings, { type ContactMode } from "./settings";

export const INBOX_CHANGED = "zagadaj-inbox-changed";

export function shortTime(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "wczoraj";
  return date.toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

type Tab = "all" | "unread" | "friends";

/** Lista czatów w stylu Messengera: wyszukiwarka, zakładki i rozmowy. */
export default function ChatSidebar() {
  const pathname = usePathname();
  const activeId = pathname.startsWith("/wiadomosci/") ? decodeURIComponent(pathname.slice("/wiadomosci/".length)) : "";
  const [items, setItems] = useState<InboxItem[]>([]);
  const [tab, setTab] = useState<Tab>("all");
  const [friendsView, setFriendsView] = useState<{ tab: Relation; n: number }>({ tab: "friend", n: 0 });
  const friendsParam = useSearchParams().get("znajomi");
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState<ChatPlayer[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(0);
  const [more, setMore] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mode, setMode] = useState<ContactMode | null>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => { setQuery((new URLSearchParams(window.location.search).get("q") ?? "").slice(0, 80)); }, []);

  // Powiadomienia o znajomych prowadzą prosto do właściwej zakładki. Parametr znika z adresu,
  // żeby kolejne kliknięcie zadziałało także wtedy, gdy czat jest już otwarty.
  useEffect(() => {
    if (!friendsParam) return;
    setQuery("");
    setTab("friends");
    setFriendsView(v => ({ tab: friendsParam === "otrzymane" ? "incoming" : "friend", n: v.n + 1 }));
    window.history.replaceState(null, "", "/wiadomosci");
  }, [friendsParam]);

  useEffect(() => {
    let active = true;
    let pending = false;
    async function refresh(initial = false) {
      if (!active || pending || (!initial && document.visibilityState !== "visible")) return;
      pending = true;
      try {
        // Kolejne strony doklejamy pod spodem („Pokaż starsze rozmowy”).
        const pages = await Promise.all(Array.from({ length: limit + 1 }, (_, page) => getInbox(page * 30)));
        const rows = pages.flat();
        if (active) { setItems(rows); setMore(pages[pages.length - 1].length === 30); setError(""); }
      } catch {
        if (active && initial) setError("Nie udało się pobrać rozmów.");
      } finally {
        pending = false;
        if (active && initial) setLoading(false);
      }
    }
    void refresh(true);
    const onChange = () => void refresh();
    const timer = window.setInterval(onChange, 15000);
    window.addEventListener("focus", onChange);
    window.addEventListener(INBOX_CHANGED, onChange);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onChange);
      window.removeEventListener(INBOX_CHANGED, onChange);
      document.removeEventListener("visibilitychange", onChange);
    };
  }, [limit]);

  useEffect(() => {
    let active = true;
    if (query.trim().length < 3) { setPlayers([]); setSearching(false); return; }
    setSearching(true);
    const timer = setTimeout(() => {
      searchPlayers(query)
        .then(rows => { if (active) setPlayers(rows); })
        .catch(() => { if (active) { setPlayers([]); setError("Nie udało się wyszukać graczy."); } })
        .finally(() => { if (active) setSearching(false); });
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  const unreadTotal = items.reduce((sum, item) => sum + (item.unread_count > 0 ? 1 : 0), 0);
  const visible = items.filter(item => tab !== "unread" || item.unread_count > 0);
  const searchMode = query.trim().length > 0;
  // Graś jest przypięty na górze czatów i można go też wyszukać.
  const wanted = query.trim().toLowerCase();
  const showGras = searchMode ? wanted.length >= 2 && ["graś", "gras", "pomoc", "asystent"].some((name) => name.startsWith(wanted)) : tab === "all";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 px-4 pb-2 pt-4">
        <Link href="/" aria-label="Wróć do gier" className="grid h-9 w-9 place-items-center rounded-full text-lg text-zinc-300 hover:bg-white/10">←</Link>
        <h1 className="flex-1 text-2xl font-black tracking-tight">Czaty</h1>
        {process.env.NEXT_PUBLIC_ZAGADAJ_DEMO === "1" && <Link href="/powiadomienia" aria-label="Powiadomienia" title="Powiadomienia" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/15">🔔</Link>}
        <button type="button" onClick={() => setSettingsOpen(true)} aria-label="Ustawienia czatu" title="Ustawienia czatu" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/15">⚙️</button>
        <button type="button" onClick={() => { setTab("all"); searchBox.current?.focus(); }} aria-label="Nowa wiadomość" title="Nowa wiadomość" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/15">✏️</button>
      </header>

      <div className="px-4 pb-2">
        <label className="relative block">
          <span className="sr-only">Szukaj graczy</span>
          <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">🔍</span>
          <input ref={searchBox} value={query} onChange={e => { setQuery(e.target.value); setPlayers([]); }} maxLength={80} placeholder="Szukaj graczy po nazwie" className="w-full rounded-full bg-white/[.07] py-2.5 pl-9 pr-9 text-sm outline-none placeholder:text-zinc-500 focus:bg-white/10 focus:ring-2 focus:ring-violet-500/60" />
          {searchMode && <button type="button" onClick={() => setQuery("")} aria-label="Wyczyść wyszukiwanie" className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-xs">×</button>}
        </label>
      </div>

      {!searchMode && (
        <div className="flex gap-2 px-4 pb-2" role="tablist" aria-label="Widok listy">
          {([["all", "Czaty"], ["unread", "Nieprzeczytane"], ["friends", "Znajomi"]] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={"rounded-full px-3 py-1.5 text-sm font-semibold transition " + (tab === key ? "bg-violet-600/25 text-violet-200" : "text-zinc-400 hover:bg-white/5")}>
              {label}{key === "unread" && unreadTotal > 0 ? ` (${unreadTotal})` : ""}
            </button>
          ))}
        </div>
      )}

      {mode === "none" && !searchMode && tab !== "friends" && (
        <button type="button" onClick={() => setSettingsOpen(true)} className="mx-4 mb-2 rounded-2xl bg-violet-500/10 p-3 text-left text-xs text-violet-100 hover:bg-violet-500/15">
          <strong className="block text-sm">Nikt nie może zacząć z Tobą rozmowy</strong>
          Kliknij, aby pozwolić znajomym lub wszystkim graczom do Ciebie pisać.
        </button>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {error && <p role="status" className="px-2 py-2 text-sm text-amber-200">{error}</p>}

        {showGras && (
          <Link href="/wiadomosci/gras" aria-current={activeId === "gras" ? "page" : undefined} className={"flex items-center gap-3 rounded-2xl px-2 py-2 transition " + (activeId === "gras" ? "bg-white/10" : "hover:bg-white/5")}>
            <GrasAvatar size={52} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-semibold">Graś<span className="rounded-full bg-violet-500/25 px-2 py-0.5 text-[11px] font-bold text-violet-200">asystent</span></span>
              <span className="block truncate text-sm text-zinc-400">Zapytaj o zasady albo problem w grze</span>
            </span>
          </Link>
        )}

        {searchMode ? (
          query.trim().length < 3 ? <p className="px-3 py-4 text-sm text-zinc-400">Wpisz co najmniej 3 znaki nazwy gracza.</p>
            : searching ? <p className="px-3 py-4 text-sm text-zinc-400">Szukam…</p>
            : players.length === 0 ? <p className="px-3 py-4 text-sm text-zinc-400">Nie znaleziono graczy. Widoczni są tylko gracze, którzy pozwolili się znaleźć.</p>
            : <ul className="space-y-2 px-2 pt-1">{players.map(p => <li key={p.user_id}><PlayerPreview player={p} /></li>)}</ul>
        ) : tab === "friends" ? (
          <Friends key={friendsView.n} initial={friendsView.tab} />
        ) : loading ? (
          <p className="px-3 py-4 text-sm text-zinc-400">Ładowanie rozmów…</p>
        ) : visible.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-zinc-400">
            <p className="text-3xl">💬</p>
            <p className="mt-2">{tab === "unread" ? "Wszystko przeczytane." : "Nie masz jeszcze rozmów."}</p>
            {tab === "all" && <button type="button" onClick={() => searchBox.current?.focus()} className="mt-3 rounded-full bg-violet-600 px-4 py-2 font-bold text-white">Znajdź gracza</button>}
          </div>
        ) : (
          <ul>
            {visible.map(item => {
              const active = item.conversation_id === activeId;
              const unread = item.unread_count > 0;
              return (
                <li key={item.conversation_id}>
                  <Link href={"/wiadomosci/" + encodeURIComponent(item.conversation_id)} aria-current={active ? "page" : undefined} className={"flex items-center gap-3 rounded-2xl px-2 py-2 transition " + (active ? "bg-white/10" : "hover:bg-white/5")}>
                    <FramedAvatar id={item.avatar ?? "avatar-01"} size={40} frameId={item.frame_id} verifiedLevel={15} />
                    <span className="min-w-0 flex-1">
                      <span className={"block truncate " + (unread ? "font-black" : "font-semibold")}>{item.display_name}</span>
                      <span className={"flex gap-1 text-sm " + (unread ? "font-semibold text-white" : "text-zinc-400")}>
                        <span className="truncate">{item.last_body ?? "Rozpocznij rozmowę"}</span>
                        {item.last_at && <span className="shrink-0">· {shortTime(item.last_at)}</span>}
                      </span>
                    </span>
                    {unread && <span className="grid min-w-5 place-items-center rounded-full bg-violet-500 px-1.5 text-xs font-bold leading-5">{item.unread_count}</span>}
                  </Link>
                </li>
              );
            })}
            {more && <li className="px-2 pt-2"><button type="button" onClick={() => setLimit(v => v + 1)} className="w-full rounded-xl py-2 text-sm text-violet-300 hover:bg-white/5">Pokaż starsze rozmowy</button></li>}
          </ul>
        )}
      </div>

      <ChatSettings open={settingsOpen} onClose={closeSettings} onModeChange={setMode} />
    </div>
  );
}
