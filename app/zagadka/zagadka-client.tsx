"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Gras, type GrasMood } from "@/components/gras";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { DAILY_NAME } from "@/lib/daily-name";

type DailyState = {
  available: boolean;
  number: number;
  day: string;
  category: string;
  mask: string;
  guessed: string;
  misses: number;
  mistakes: number;
  maxMistakes: number;
  solved: boolean;
  finished: boolean;
  answer: string | null;
  member: boolean;
  streak: number;
  best: number;
  reward: number;
  bonus: number;
};

type Friend = { name: string; me: boolean; solved: boolean; mistakes: number; streak: number };

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM", "ĄĆĘŁŃÓŚŹŻ"];
const LETTER = /^[A-ZĄĆĘŁŃÓŚŹŻ]$/;
const GUEST_KEY = "zagraj-zagadka";

function readGuest(day: string): { letters: string; misses: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_KEY) ?? "null");
    if (raw && raw.day === day) return { letters: String(raw.letters ?? ""), misses: Number(raw.misses ?? 0) };
  } catch {}
  return { letters: "", misses: 0 };
}

function saveGuest(state: DailyState) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify({ day: state.day, letters: state.guessed, misses: state.misses }));
  } catch {}
}

function untilMidnight() {
  const now = new Date();
  const warsaw = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Warsaw" }));
  const next = new Date(warsaw);
  next.setHours(24, 0, 0, 0);
  const ms = next.getTime() - warsaw.getTime();
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h} h ${m} min`;
}

function dniLabel(n: number) {
  return n === 1 ? "dzień" : "dni";
}

export default function ZagadkaClient() {
  const [state, setState] = useState<DailyState | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "none">("loading");
  const [busy, setBusy] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [showPhrase, setShowPhrase] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [remindHour, setRemindHour] = useState(19);

  const call = useCallback(async (args: Record<string, unknown>, prev?: DailyState | null) => {
    const client = createPartyPlayAuthClient();
    const guest = prev && !prev.member ? { p_guest_letters: prev.guessed, p_guest_misses: prev.misses } : {};
    const { data, error } = await client.rpc("zagraj_daily", { ...guest, ...args });
    if (error || !data) throw error ?? new Error("daily");
    return data as DailyState;
  }, []);

  const loadFriends = useCallback(async () => {
    try {
      const { data } = await createPartyPlayAuthClient().rpc("zagraj_daily_friends");
      if (Array.isArray(data)) setFriends(data as Friend[]);
    } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      try {
        let s = await call({});
        if (!s.available) return setStatus("none");
        if (!s.member) {
          const g = readGuest(s.day);
          if (g.letters || g.misses) s = await call({ p_guest_letters: g.letters, p_guest_misses: g.misses });
        }
        setState(s);
        setStatus("ready");
        if (s.member && s.finished) void loadFriends();
      } catch {
        setStatus("error");
      }
    })();
  }, [call, loadFriends]);

  const play = useCallback(
    async (args: { p_letter?: string; p_phrase?: string }) => {
      if (!state || state.finished || busy) return;
      setBusy(true);
      try {
        const before = state.mistakes;
        const next = await call(args, state);
        setState(next);
        if (!next.member) saveGuest(next);
        if (next.mistakes > before && !next.finished) {
          setFlash(args.p_phrase ? "To nie to hasło" : `Brak litery ${args.p_letter}`);
          setTimeout(() => setFlash(null), 1400);
        }
        if (next.finished && next.member) void loadFriends();
        if (args.p_phrase) setPhrase("");
      } catch {
        setFlash("Coś poszło nie tak. Spróbuj jeszcze raz.");
        setTimeout(() => setFlash(null), 1800);
      } finally {
        setBusy(false);
      }
    },
    [state, busy, call, loadFriends],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (showPhrase || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (LETTER.test(k)) void play({ p_letter: k });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play, showPhrase]);

  const words = useMemo(() => (state ? state.mask.split(" ") : []), [state]);
  const revealed = state?.finished && state.answer ? state.answer : state?.mask ?? "";

  const mood: GrasMood = !state ? "idle" : state.solved ? "happy" : state.finished ? "sad" : state.mistakes >= 3 ? "tense" : "idle";
  const graText = !state
    ? ""
    : state.solved
      ? state.mistakes === 0
        ? "Bez ani jednego błędu! Szacun."
        : "Jest! Hasło rozwiązane."
      : state.finished
        ? "Tym razem hasło wygrało. Jutro odegrasz się!"
        : state.mistakes >= 3
          ? "Uwaga, zostało mało serduszek…"
          : "Zgaduj litery albo całe hasło. Masz 5 serduszek.";

  function shareText() {
    if (!state) return "";
    const hearts = "❤️".repeat(Math.max(0, state.maxMistakes - state.mistakes)) + "🖤".repeat(Math.min(state.maxMistakes, state.mistakes));
    const line = state.solved ? `Rozwiązane · błędy: ${state.mistakes}/${state.maxMistakes}` : "Hasło mnie pokonało 😅";
    const streak = state.member && state.streak > 0 ? `\n🔥 Seria: ${state.streak} ${dniLabel(state.streak)}` : "";
    return `zaGRAj · ${DAILY_NAME} #${state.number}\n${hearts}\n${line}${streak}\nZagraj: zagraj.fun/zagadka`;
  }

  function resultImageUrl() {
    if (!state) return "/zagadka/wynik";
    const p = new URLSearchParams({ n: String(state.number), s: String(state.member ? state.streak : 0), m: String(state.mistakes), ok: state.solved ? "1" : "0" });
    return `/zagadka/wynik?${p}`;
  }

  async function share() {
    const text = shareText();
    setSharing(true);
    try {
      const blob = await (await fetch(resultImageUrl())).blob();
      const file = new File([blob], `zagadka-${state?.number ?? ""}-seria.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      await navigator.clipboard?.writeText(text).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Zamknięte okno udostępniania albo brak obrazka: nic nie robimy.
    } finally {
      setSharing(false);
    }
  }

  if (status === "loading") return <div className="py-24 text-center text-zinc-400">Ładuję zagadkę…</div>;
  if (status === "none") return <div className="py-24 text-center text-zinc-400">Dzisiejsza zagadka jeszcze się szykuje. Zajrzyj za chwilę!</div>;
  if (status === "error" || !state) return <div className="py-24 text-center text-zinc-400">Nie udało się wczytać zagadki. Odśwież stronę.</div>;

  const wrong = state.guessed.split("").filter((l) => !revealed.includes(l));
  const used = new Set(state.guessed.split(""));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[.18em] text-violet-300">{DAILY_NAME} #{state.number}</p>
          <h1 className="mt-1 text-3xl font-black sm:text-4xl">Odgadnij hasło</h1>
        </div>
        <div className="flex items-center gap-2">
          {state.member ? (
            <span className="rounded-2xl border border-orange-300/25 bg-orange-400/10 px-4 py-2 text-sm font-black text-orange-200" title={`Najdłuższa seria: ${state.best}`}>
              🔥 {state.streak} {dniLabel(state.streak)}
            </span>
          ) : (
            <Link href="/login?next=/zagadka" className="rounded-2xl border border-white/12 bg-white/[.05] px-4 py-2 text-sm font-bold text-zinc-200 hover:bg-white/10">
              🔥 Zaloguj się, by zbierać serię
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4 rounded-3xl border border-white/8 bg-white/[.03] p-4">
        <Gras game="zakrecone-haslo" mood={mood} size={74} />
        <div>
          <p className="text-xs font-black uppercase tracking-[.14em] text-zinc-500">Kategoria</p>
          <p className="text-xl font-black text-cyan-200">{state.category}</p>
          <p className="mt-1 text-sm text-zinc-300">{graText}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-3 rounded-3xl border border-violet-400/20 bg-gradient-to-b from-violet-950/60 to-[#0a0718] px-3 py-7" aria-label="Hasło">
        {words.map((word, wi) => {
          const start = words.slice(0, wi).reduce((n, w) => n + w.length + 1, 0);
          const long = word.length > 8;
          return (
            <div key={wi} className={`flex max-w-full ${long ? "gap-[3px] sm:gap-1.5" : "gap-1.5"}`}>
              {word.split("").map((ch, ci) => {
                const real = revealed[start + ci];
                const hidden = ch === "_" && !state.finished;
                const missed = ch === "_" && state.finished && !state.solved;
                return (
                  <span
                    key={ci}
                    style={long ? { width: `min(2.5rem, calc((100vw - 6.5rem) / ${word.length} - 3px))` } : undefined}
                    className={`grid h-11 ${long ? "text-base" : "w-8 text-xl sm:w-10"} place-items-center rounded-lg font-black sm:h-14 sm:text-2xl ${
                      hidden
                        ? "bg-white/90 text-transparent shadow-[inset_0_-4px_0_rgba(0,0,0,.15)]"
                        : missed
                          ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40"
                          : "bg-cyan-300 text-[#0b0a1c] shadow-[0_0_18px_rgba(34,211,238,.35)]"
                    }`}
                  >
                    {hidden ? "·" : real}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex gap-1 text-2xl" aria-label={`Błędy: ${state.mistakes} z ${state.maxMistakes}`}>
          {Array.from({ length: state.maxMistakes }, (_, i) => (
            <span key={i} className={i < state.maxMistakes - state.mistakes ? "" : "opacity-30 grayscale"}>
              {i < state.maxMistakes - state.mistakes ? "❤️" : "🖤"}
            </span>
          ))}
        </div>
        {wrong.length > 0 && <p className="text-sm text-zinc-500">Pudła: <span className="font-black tracking-widest text-rose-300">{wrong.join(" ")}</span></p>}
      </div>
      {flash && <p className="mt-3 text-center text-sm font-bold text-rose-300" role="status">{flash}</p>}

      {!state.finished ? (
        <>
          <div className="mt-6 space-y-2">
            {ROWS.map((row) => (
              <div key={row} className="flex justify-center gap-1.5">
                {row.split("").map((l) => {
                  const isUsed = used.has(l);
                  const hit = isUsed && revealed.includes(l);
                  return (
                    <button
                      key={l}
                      type="button"
                      disabled={isUsed || busy}
                      onClick={() => void play({ p_letter: l })}
                      className={`h-11 min-w-0 flex-1 basis-0 rounded-lg text-base font-black transition sm:h-12 sm:max-w-12 ${
                        isUsed
                          ? hit
                            ? "bg-cyan-400/25 text-cyan-200"
                            : "bg-white/[.03] text-zinc-600 line-through"
                          : "bg-white/10 text-white hover:bg-violet-500/60 active:scale-95"
                      }`}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-5 text-center">
            {showPhrase ? (
              <form
                className="flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (phrase.trim()) void play({ p_phrase: phrase });
                }}
              >
                <input
                  autoFocus
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  maxLength={80}
                  placeholder="Wpisz całe hasło"
                  className="flex-1 rounded-xl border border-white/15 bg-black/30 px-4 py-3 font-bold uppercase outline-none focus:border-violet-400"
                />
                <button disabled={busy} className="rounded-xl bg-violet-600 px-5 py-3 font-black hover:bg-violet-500">Sprawdź</button>
                <button type="button" onClick={() => setShowPhrase(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-zinc-400 hover:text-white">Anuluj</button>
              </form>
            ) : (
              <button type="button" onClick={() => setShowPhrase(true)} className="rounded-xl border border-violet-400/40 px-5 py-3 text-sm font-black text-violet-200 hover:bg-violet-500/15">
                💡 Znam hasło
              </button>
            )}
            <p className="mt-2 text-xs text-zinc-500">Złe hasło kosztuje jedno serduszko.</p>
          </div>
        </>
      ) : (
        <section className="mt-7 rounded-3xl border border-white/10 bg-white/[.04] p-5 text-center">
          <p className="text-2xl font-black">{state.solved ? "🎉 Rozwiązane!" : "Hasło: " + state.answer}</p>
          {state.member ? (
            <p className="mt-2 text-zinc-300">
              🔥 Seria: <strong className="text-orange-200">{state.streak} {dniLabel(state.streak)}</strong>
              {state.reward > 0 && <> · +{state.reward} żetonów</>}
              {state.bonus > 0 && <> · bonus za serię +{state.bonus}</>}
            </p>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">
              <Link href="/rejestracja" className="font-bold text-violet-300 underline">Załóż konto</Link>, a za każdą zagadkę dostaniesz żetony i zaczniesz zbierać serię dni 🔥
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => void share()} className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-3 font-black">
              {sharing ? "Przygotowuję grafikę…" : copied ? "Grafika pobrana ✓" : "📸 Pochwal się na relacji"}
            </button>
            <Link href="/#gry" className="rounded-xl border border-white/15 px-6 py-3 font-black hover:bg-white/10">Zagraj w gry ze znajomymi</Link>
          </div>
          <p className="mt-4 text-sm text-zinc-500">Następna zagadka za {untilMidnight()}.</p>
        </section>
      )}

      {state.member && state.finished && friends.length > 0 && (
        <section className="mt-6 rounded-3xl border border-white/8 bg-white/[.03] p-5">
          <h2 className="text-xs font-black uppercase tracking-[.16em] text-zinc-500">Dziś u Ciebie i znajomych</h2>
          <ol className="mt-3 space-y-2">
            {friends.map((f, i) => (
              <li key={i} className={`flex items-center justify-between rounded-xl px-3 py-2 ${f.me ? "bg-violet-500/15" : "bg-white/[.03]"}`}>
                <span className="font-bold">{i + 1}. {f.name}{f.me ? " (Ty)" : ""}</span>
                <span className="text-sm text-zinc-300">
                  {f.solved ? `✓ błędy: ${f.mistakes}` : "✗"} · 🔥 {f.streak}
                </span>
              </li>
            ))}
          </ol>
          {friends.length === 1 && <p className="mt-3 text-sm text-zinc-500">Zaproś znajomych, żeby rywalizować codziennie.</p>}
        </section>
      )}
      <section className="mt-6 rounded-3xl border border-white/8 bg-white/[.03] p-5">
        <h2 className="text-lg font-black">📅 Codzienne przypomnienie</h2>
        <p className="mt-1 text-sm text-zinc-400">Dodaj do kalendarza wydarzenie powtarzane codziennie, żeby nie przerwać serii.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="text-sm font-bold text-zinc-300" htmlFor="remind-hour">Godzina</label>
          <select
            id="remind-hour"
            value={remindHour}
            onChange={(e) => setRemindHour(Number(e.target.value))}
            className="rounded-xl border border-white/15 bg-[#0b0a1c] px-3 py-2.5 font-bold"
          >
            {[7, 8, 9, 12, 15, 18, 19, 20, 21, 22].map((h) => (
              <option key={h} value={h}>{h}:00</option>
            ))}
          </select>
          <a href={`/zagadka/przypomnienie?h=${remindHour}`} className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-black hover:bg-white/15">
            iPhone / Outlook
          </a>
          <a
            href={googleCalendarUrl(remindHour)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-black hover:bg-white/15"
          >
            Kalendarz Google
          </a>
        </div>
      </section>
    </div>
  );
}

function googleCalendarUrl(hour: number) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).replaceAll("-", "");
  const hh = String(hour).padStart(2, "0");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `🔥 ${DAILY_NAME} na zaGRAj`,
    dates: `${day}T${hh}0000/${day}T${hh}1000`,
    ctz: "Europe/Warsaw",
    recur: "RRULE:FREQ=DAILY",
    details: "Nowe hasło czeka. Nie przerwij serii! https://www.zagraj.fun/zagadka",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
