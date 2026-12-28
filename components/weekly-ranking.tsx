"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

type Entry = { pos: number; points: number; name: string; avatar: string; userId: string; me: boolean };
type Weekly = {
  week: string;
  start: string;
  end: string;
  entries: Entry[];
  mine: { pos: number; points: number } | null;
  lastPodium: { pos: number; name: string; amount: number }[];
  prizes: number[];
};

const MEDALS = ["🥇", "🥈", "🥉"];

function untilMonday() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Warsaw" }));
  const next = new Date(now);
  next.setDate(now.getDate() + ((8 - now.getDay()) % 7 || 7));
  next.setHours(0, 0, 0, 0);
  const ms = next.getTime() - now.getTime();
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  return d > 0 ? `${d} d ${h} h` : `${h} h ${Math.floor((ms % 3600000) / 60000)} min`;
}

export default function WeeklyRanking() {
  const [friends, setFriends] = useState(false);
  const [data, setData] = useState<Weekly | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setState("loading");
      try {
        const client = createPartyPlayAuthClient();
        const { data: s } = await client.auth.getSession();
        const token = s.session?.access_token;
        // Najpierw doliczamy żetony z ostatnich gier, żeby ranking był aktualny.
        if (token) await fetch("/api/account/tokens", { method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
        const { data: res, error } = await client.rpc("zagraj_weekly_ranking", { p_friends: friends });
        if (error || !res) throw error ?? new Error("weekly");
        if (!cancelled) {
          setData(res as Weekly);
          setState("ready");
        }
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [friends]);

  return (
    <section className="mt-6">
      <div className="rounded-[2rem] border border-amber-300/20 bg-gradient-to-br from-amber-400/[.10] via-violet-600/[.08] to-transparent p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.24em] text-amber-300">Ranking tygodnia</p>
            <h2 className="mt-1 text-2xl font-black sm:text-3xl">Kto zbierze najwięcej żetonów?</h2>
            <p className="mt-1 text-sm text-zinc-400">Liczą się żetony zdobyte od poniedziałku: gry, wygrane, odznaki, Hasełko. Koniec tygodnia za {untilMonday()}.</p>
          </div>
          <div className="flex gap-2">
            {data?.prizes.map((p, i) => (
              <span key={i} className="rounded-xl border border-amber-300/25 bg-black/20 px-3 py-2 text-sm font-black text-amber-100">
                {MEDALS[i]} +{p}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-4 inline-flex rounded-xl border border-white/10 bg-black/20 p-1 text-sm font-black">
          {[false, true].map((f) => (
            <button key={String(f)} type="button" onClick={() => setFriends(f)} aria-pressed={friends === f} className={`rounded-lg px-4 py-2 ${friends === f ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"}`}>
              {f ? "Znajomi" : "Wszyscy"}
            </button>
          ))}
        </div>
      </div>

      {state === "loading" && <p className="mt-4 rounded-2xl border border-white/8 bg-white/[.025] p-5 text-sm font-bold text-violet-200">Ładujemy ranking tygodnia…</p>}
      {state === "error" && <p className="mt-4 rounded-2xl border border-red-400/20 bg-red-400/10 p-5 text-sm font-bold text-red-200">Nie udało się pobrać rankingu tygodnia.</p>}
      {state === "ready" && data && (
        <>
          {data.entries.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-white/8 bg-white/[.025] p-5 text-sm text-zinc-400">
              {friends ? "Twoi znajomi nie zdobyli jeszcze żetonów w tym tygodniu." : "W tym tygodniu nikt jeszcze nie zdobył żetonów."} Zagraj albo rozwiąż <Link href="/zagadka" className="font-bold text-orange-200 underline">Hasełko</Link>, żeby wskoczyć na podium!
            </p>
          ) : (
            <ol className="mt-4 space-y-2">
              {data.entries.map((e) => (
                <li key={e.userId} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${e.me ? "border-violet-300/35 bg-violet-400/[.10]" : e.pos <= 3 ? "border-amber-300/20 bg-amber-300/[.04]" : "border-white/8 bg-white/[.025]"}`}>
                  <span className="w-8 shrink-0 text-center text-lg font-black text-zinc-400">{e.pos <= 3 ? MEDALS[e.pos - 1] : e.pos}</span>
                  <span className="inline-flex shrink-0 overflow-hidden rounded-full">
                    <PartyPlayAvatar id={e.avatar} size={36} />
                  </span>
                  <Link href={e.me ? "/profil" : `/gracz/${encodeURIComponent(e.userId)}`} className="min-w-0 flex-1 truncate font-black hover:underline">
                    {e.name}
                    {e.me && <span className="ml-2 text-xs text-violet-200">(Ty)</span>}
                  </Link>
                  <span className="shrink-0 font-black text-amber-200">{e.points} Ż</span>
                </li>
              ))}
            </ol>
          )}
          {data.mine && data.mine.pos > 50 && (
            <p className="mt-3 rounded-2xl border border-violet-300/25 bg-violet-400/10 px-4 py-3 text-sm font-bold">Twoje miejsce: {data.mine.pos} · {data.mine.points} Ż</p>
          )}
          {!data.mine && <p className="mt-3 text-sm text-zinc-500">Nie masz jeszcze żetonów w tym tygodniu. Wystarczy jedna gra albo dzisiejsze Hasełko.</p>}
          {data.lastPodium.length > 0 && (
            <p className="mt-4 text-sm text-zinc-400">
              Podium poprzedniego tygodnia: {data.lastPodium.map((p) => `${MEDALS[p.pos - 1]} ${p.name} (+${p.amount} Ż)`).join(" · ")}
            </p>
          )}
        </>
      )}
    </section>
  );
}
