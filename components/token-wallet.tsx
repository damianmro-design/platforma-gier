"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { claimReferral } from "@/lib/polecenie";
import { getPartyPlayGameMeta } from "@/lib/partyplay-games";

type TokenEntry = { kind: string; amount: number; label: string | null; day: string | null; at: string };
type TokenState = { balance: number; today: number; dailyCap: number; synced: boolean; history: TokenEntry[] };

export const TOKEN_RULES = [
  { amount: 20, text: "za ukończoną grę" },
  { amount: 30, text: "więcej za wygraną" },
  { amount: 50, text: "za nową odznakę" },
  { amount: 100, text: "za nowy poziom" },
  { amount: 100, text: "za zaproszoną osobę" },
];

function entryText(entry: TokenEntry) {
  if (entry.kind === "game") {
    const [slug, won] = (entry.label ?? "").split(":");
    const name = slug ? getPartyPlayGameMeta(slug).label : "Gra";
    return `${name}${won === "won" ? " · wygrana" : ""}`;
  }
  if (entry.kind === "level") return `Nowy poziom ${entry.label ?? ""}`.trim();
  if (entry.kind === "badge") {
    const count = Number(entry.label ?? 1);
    if (count <= 1) return "Nowa odznaka";
    const few = count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14);
    return `${count} ${few ? "nowe odznaki" : "nowych odznak"}`;
  }
  if (entry.kind === "spend") return entry.label ? `Zakup: ${entry.label}` : "Zakup w sklepie";
  if (entry.kind === "refund") return "Zwrot żetonów";
  return entry.label ?? "Bonus";
}

function dateText(entry: TokenEntry) {
  const value = entry.day ?? entry.at;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
}

/** Łączy kolejne wpisy „Nowa odznaka” z tego samego dnia w jeden wiersz. */
function groupBadges(entries: TokenEntry[]) {
  const result: TokenEntry[] = [];
  for (const entry of entries) {
    const last = result[result.length - 1];
    if (entry.kind === "badge" && last?.kind === "badge" && last.at.slice(0, 10) === entry.at.slice(0, 10)) {
      result[result.length - 1] = { ...last, amount: last.amount + entry.amount, label: String(Number(last.label ?? 1) + 1) };
    } else {
      result.push(entry.kind === "badge" ? { ...entry, label: "1" } : entry);
    }
  }
  return result;
}

/** Saldo i historia żetonów. Przy otwarciu nalicza żetony za nowe, potwierdzone gry. */
export default function TokenWallet() {
  const [state, setState] = useState<TokenState | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createPartyPlayAuthClient();
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!data.session || !token) throw new Error("guest");
        await claimReferral(supabase, data.session.user);
        const response = await fetch("/api/account/tokens", { method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error("tokens");
        const next = (await response.json()) as TokenState;
        if (active) {
          setState(next);
          setStatus("ready");
        }
      } catch {
        if (active) setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const history = groupBadges(state?.history ?? []);
  const visible = showAll ? history : history.slice(0, 5);
  const todayPercent = state ? Math.min(100, Math.round((100 * state.today) / Math.max(1, state.dailyCap))) : 0;

  return (
    <section id="zetony" className="mt-5 scroll-mt-6 rounded-[2rem] border border-amber-300/20 bg-gradient-to-br from-amber-300/[.07] via-[#0a0d1c]/92 to-[#0a0d1c]/92 p-6 sm:p-8" aria-label="Żetony">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-black uppercase tracking-[.24em] text-amber-300">ŻETONY zaGRAj</span>
          <h2 className="mt-2 text-2xl font-black">Zdobywasz je za granie</h2>
          <p className="mt-1 text-sm text-zinc-400">Żetonów nie da się kupić. Wydasz je w sklepie na okładkę profilu i prezenty dla innych graczy.</p>
          <Link href="/sklep" className="mt-3 inline-block rounded-full bg-amber-300 px-5 py-2.5 text-sm font-black text-amber-950 hover:bg-amber-200">🛒 Przejdź do sklepu</Link>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-amber-500 text-lg font-black text-amber-950" aria-hidden="true">Ż</span>
          <div>
            <strong className="block text-3xl font-black leading-none">{status === "ready" ? state?.balance ?? 0 : "…"}</strong>
            <span className="text-xs text-zinc-400">Twoje żetony</span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {TOKEN_RULES.map((rule) => (
          <div key={rule.text} className="rounded-2xl border border-white/8 bg-black/15 p-3">
            <strong className="block text-xl font-black text-amber-200">+{rule.amount}</strong>
            <span className="text-xs text-zinc-400">{rule.text}</span>
          </div>
        ))}
      </div>

      {status === "ready" && state && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>Dziś za gry i wygrane</span>
            <span>{state.today}/{state.dailyCap}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Dzienny limit żetonów za gry" aria-valuenow={state.today} aria-valuemin={0} aria-valuemax={state.dailyCap}>
            <div className="h-full rounded-full bg-amber-400" style={{ width: `${todayPercent}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-500">Limit chroni przed nabijaniem żetonów. Za odznaki i poziomy limitu nie ma.</p>
        </div>
      )}

      {status === "loading" && <p className="mt-5 text-sm text-zinc-400">Liczymy Twoje żetony…</p>}
      {status === "error" && <p className="mt-5 text-sm text-amber-200">Nie udało się wczytać żetonów. Odśwież stronę.</p>}
      {status === "ready" && state && !state.synced && (
        <p className="mt-5 text-sm text-zinc-400">Naliczanie żetonów jeszcze się nie uruchomiło. Zajrzyj tu za chwilę.</p>
      )}

      {status === "ready" && history.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-black">Historia</h3>
          <ul className="mt-2 divide-y divide-white/[.06]">
            {visible.map((entry, index) => (
              <li key={entry.at + index} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate">{entryText(entry)}</span>
                <span className="text-xs text-zinc-500">{dateText(entry)}</span>
                <span className={"w-24 text-right font-black " + (entry.amount > 0 ? "text-amber-200" : entry.amount < 0 ? "text-red-300" : "text-zinc-500")}>
                  {entry.amount > 0 ? `+${entry.amount}` : entry.amount < 0 ? entry.amount : "limit dzienny"}
                </span>
              </li>
            ))}
          </ul>
          {history.length > 5 && (
            <button type="button" onClick={() => setShowAll((value) => !value)} className="mt-2 text-sm font-bold text-violet-300">
              {showAll ? "Pokaż mniej" : `Pokaż więcej (${history.length})`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
