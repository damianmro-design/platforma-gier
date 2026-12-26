"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { referralConfigWarnings, type ReferralAppFlags, type ReferralPolicy } from "@/lib/referral-admin.mjs";

type Issue = { id: string; status: string; created_at: string; attempts: number; retry_at: string | null; last_error: string | null };
type Summary = {
  codes: number;
  referrals: { total: number; pending: number; qualified: number; rewarded: number; rejected: number };
  keys_issued: number;
  keys_spent: number;
  tokens_issued: number;
  games_unlocked: number;
  starters_chosen: number;
  awaiting_email: number;
  retrying: number;
  manual_review: number;
  monitoring?: {
    referrals_24h: number; active_referrers_24h: number; max_per_referrer_24h: number;
    rewarded_24h: number; same_mailbox_rejected: number; confirmed_waiting_over_1h: number;
  };
  policy: ReferralPolicy | null;
  issues: Issue[];
};
type Payload = { enabled: true; summary: Summary; app: ReferralAppFlags };

const box = "rounded-3xl border border-white/10 bg-white/[.035] p-5 sm:p-6";
const ERRORS: Record<string, string> = {
  overflow_not_configured: "Brak ustawionej liczby Żetonów za polecenie",
  referrer_ineligible: "Konto polecającego nie spełnia warunków",
  not_confirmed: "Adres e-mail nie jest potwierdzony",
  disabled: "Nagrody były wyłączone",
};
const number = (value: number) => value.toLocaleString("pl-PL");
const date = (value: string) => new Date(value).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });

export default function AdminReferralsPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const requestId = useRef(0);
  const loadedUser = useRef<string | null>(null);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setData(null);
    setError("");
    setDisabled(false);
    try {
      const { data: { session } } = await createPartyPlayAuthClient().auth.getSession();
      if (id !== requestId.current) return;
      loadedUser.current = session?.user.id ?? null;
      if (!session?.access_token) throw new Error("Zaloguj się kontem właściciela.");
      const response = await fetch("/api/admin/referrals", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
      const payload = await response.json();
      if (id !== requestId.current) return;
      if (response.status === 404 && payload.enabled === false) {
        setData(null);
        setDisabled(true);
        return;
      }
      if (!response.ok) throw new Error(payload.error ?? "Nie udało się pobrać statystyk.");
      setData(payload);
    } catch (err) {
      if (id !== requestId.current) return;
      // Bez danych z poprzedniego odczytu, żeby stare liczby nie wyglądały na aktualne.
      setData(null);
      setError(err instanceof Error ? err.message : "Nie udało się pobrać statystyk.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const auth = createPartyPlayAuthClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: { subscription } } = auth.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      const user = session?.user.id ?? null;
      if (event !== "SIGNED_OUT" && user === loadedUser.current) return;
      // Natychmiast ukryj poprzednie dane oraz unieważnij trwający odczyt.
      ++requestId.current;
      loadedUser.current = user;
      setData(null);
      setDisabled(false);
      setError("");
      setLoading(true);
      clearTimeout(timer);
      // Odczyt sesji poza callbackiem Supabase, żeby nie blokować jego wewnętrznej blokady auth.
      timer = setTimeout(() => void load(), 0);
    });
    void load();
    return () => {
      ++requestId.current;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [load]);

  const s = data?.summary;
  const warnings = data ? referralConfigWarnings(data.app, data.summary.policy) : [];
  const policy = s?.policy;

  return <main className="min-h-screen bg-[#050713] px-4 pb-20 text-white sm:px-8">
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 py-6">
        <div>
          <Link href="/admin" className="text-xs font-bold text-violet-300 hover:text-white">← Pulpit administratora</Link>
          <h1 className="mt-6 text-3xl font-black tracking-tight sm:text-4xl">Zaproś do gry</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">Program poleceń: statystyki i nieudane rozliczenia. Bez adresów e-mail i nazw graczy.</p>
        </div>
        <button type="button" disabled={loading} onClick={() => void load()} className="rounded-xl border border-violet-400/30 px-4 py-3 text-sm font-bold text-violet-200 hover:bg-violet-400/10 disabled:opacity-50">{loading ? "Wczytuję…" : "Odśwież"}</button>
      </header>

      {error && <div role="alert" className="mt-6 rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200">{error}</div>}
      {disabled && <p className="mt-8 text-zinc-300">Panel programu poleceń jest wyłączony w ustawieniach serwera.</p>}
      {loading && !data && !error && <p role="status" className="mt-8 text-zinc-300">Wczytuję statystyki…</p>}

      {s && <div className="mt-7 space-y-5">
        {warnings.length > 0 && <section role="alert" className="rounded-3xl border border-amber-400/30 bg-amber-400/10 p-5 sm:p-6">
          <h2 className="font-black text-amber-100">Niespójna konfiguracja</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-amber-100/90">{warnings.map((text) => <li key={text}>{text}</li>)}</ul>
        </section>}

        <section className={box}>
          <h2 className="text-xl font-black">Polecenia</h2>
          <Stats items={[
            ["Wszystkie", s.referrals.total],
            ["Nagrodzone", s.referrals.rewarded],
            ["Bez potwierdzonego e-maila", s.awaiting_email],
            ["W kolejce do nagrody", s.referrals.pending + s.referrals.qualified - s.awaiting_email],
            ["Odrzucone", s.referrals.rejected],
            ["Gracze z linkiem", s.codes],
          ]} />
        </section>

        <section className={box}>
          <h2 className="text-xl font-black">Monitoring programu</h2>
          {s.monitoring ? <>
            <Stats items={[
              ["Nowe polecenia w ciągu 24 h", s.monitoring.referrals_24h],
              ["Polecający aktywni w ciągu 24 h", s.monitoring.active_referrers_24h],
              ["Najwięcej poleceń jednego gracza w 24 h", s.monitoring.max_per_referrer_24h],
              ["Nagrody przyznane w ciągu 24 h", s.monitoring.rewarded_24h],
              ["Odrzucone: ta sama skrzynka", s.monitoring.same_mailbox_rejected],
              ["Potwierdzone, bez nagrody ponad 1 h", s.monitoring.confirmed_waiting_over_1h],
            ]} />
            {s.monitoring.confirmed_waiting_over_1h > 0 && policy?.rewards_enabled && <p role="status" className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">Sprawdź kolejkę rozliczeń i harmonogram. Część potwierdzonych poleceń czeka ponad godzinę.</p>}
            <p className="mt-3 text-xs leading-5 text-zinc-400">Dane zbiorcze z aktualnie istniejących poleceń. Duża liczba zaproszeń sama w sobie nie oznacza nadużycia i nie blokuje kont.</p>
          </> : <p className="mt-3 text-sm text-zinc-400">Monitoring nie jest dostępny w tej wersji bazy. Pozostałe statystyki nadal działają.</p>}
        </section>

        <section className={box}>
          <h2 className="text-xl font-black">Nagrody</h2>
          <Stats items={[
            ["Wydane Klucze", s.keys_issued],
            ["Wykorzystane Klucze", s.keys_spent],
            ["Klucze na kontach", s.keys_issued - s.keys_spent],
            ["Gry odblokowane Kluczem", s.games_unlocked],
            ["Wybrane gry startowe", s.starters_chosen],
            ["Żetony za polecenia", s.tokens_issued],
          ]} />
        </section>

        <section className={box}>
          <h2 className="text-xl font-black">Nieudane rozliczenia</h2>
          <p className="mt-2 text-sm text-zinc-400">Czekają na kolejną próbę: {number(s.retrying)}. Do ręcznej weryfikacji po 8 próbach: <strong className={s.manual_review ? "text-red-300" : "text-white"}>{number(s.manual_review)}</strong>.</p>
          {s.issues.length === 0 ? <p className="mt-4 text-sm text-emerald-300">Brak problemów z rozliczeniami.</p> : <ul className="mt-4 space-y-3">
            {s.issues.map((issue) => <li key={issue.id} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{ERRORS[issue.last_error ?? ""] ?? `Błąd techniczny (${issue.last_error ?? "nieznany"})`}</strong>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${issue.attempts >= 8 ? "bg-red-400/15 text-red-200" : "bg-amber-400/15 text-amber-200"}`}>{issue.attempts >= 8 ? "Do weryfikacji" : `Próba ${issue.attempts} z 8`}</span>
              </div>
              <p className="mt-2 text-xs text-zinc-400">Polecenie z {date(issue.created_at)}{issue.attempts < 8 && issue.retry_at ? `, kolejna próba po ${date(issue.retry_at)}` : ""}</p>
              <p className="mt-1 break-all font-mono text-xs text-zinc-500">{issue.id}</p>
              <RetryForm id={issue.id} onDone={load} />
            </li>)}
          </ul>}
        </section>

        <section className={box}>
          <h2 className="text-xl font-black">Konfiguracja w bazie</h2>
          {policy ? <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <Row label="Przyjmowanie poleceń" value={policy.capture_enabled ? "Włączone" : "Wyłączone"} />
            <Row label="Naliczanie nagród" value={policy.rewards_enabled ? "Włączone" : "Wyłączone"} />
            <Row label="Blokada tworzenia gier" value={policy.hosting_gate_enabled ? "Włączona" : "Wyłączona"} />
            <Row label="Żetony po odblokowaniu wszystkich gier" value={number(policy.overflow_tokens)} />
            <Row label="Rozgrywki bez konta" value={number(policy.guest_plays)} />
            <Row label="Gry do wyboru na koncie" value={number(policy.starter_slots)} />
            <Row label="Gry poza programem, zawsze dostępne" value={policy.open_slugs.length ? policy.open_slugs.join(", ") : "Brak"} />
          </dl> : <p className="mt-4 text-sm text-red-200">Brak konfiguracji.</p>}
        </section>
      </div>}
    </div>
  </main>;
}

function Stats({ items }: { items: [string, number][] }) {
  return <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
    {items.map(([label, value]) => <div key={label} className="flex flex-col-reverse justify-end rounded-2xl border border-white/10 bg-black/20 p-4">
      <dt className="mt-1 text-xs leading-5 text-zinc-400">{label}</dt>
      <dd className="text-3xl font-black tabular-nums">{number(value)}</dd>
    </div>)}
  </dl>;
}

function Row({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-zinc-400">{label}</dt><dd className="mt-1 break-words font-bold">{value}</dd></div>;
}

const RETRY_RESULTS: Record<string, string> = {
  key: "Przyznano Klucz.",
  tokens: "Przyznano Żetony.",
  already_rewarded: "Nagroda była już przyznana.",
  already_closed: "To polecenie jest już zamknięte.",
  rejected_same_mailbox: "Odrzucone: to druga rejestracja tej samej skrzynki.",
};

function RetryForm({ id, onDone }: { id: string; onDone: () => Promise<void> }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);

  async function retry(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setNeedsMfa(false);
    try {
      const { data: { session } } = await createPartyPlayAuthClient().auth.getSession();
      const response = await fetch("/api/admin/referrals", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token ?? ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id, reason }),
      });
      const payload = await response.json();
      setNeedsMfa(payload.code === "MFA_REQUIRED");
      if (!response.ok) throw new Error(payload.error ?? "Nie udało się ponowić rozliczenia.");
      const done = RETRY_RESULTS[payload.result];
      setMessage(done ?? `Nadal się nie udało: ${ERRORS[payload.result] ?? payload.result}`);
      if (done) window.setTimeout(() => void onDone(), 1500);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Nie udało się ponowić rozliczenia.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={(event) => void retry(event)} className="mt-3 flex flex-wrap gap-2">
    <input value={reason} onChange={(event) => setReason(event.target.value)} required minLength={5} maxLength={300} aria-label="Powód ponowienia" placeholder="Powód ponowienia" className="w-full rounded-xl border border-white/15 bg-[#090d1d] px-3 py-2 text-sm sm:w-auto sm:flex-1" />
    <button type="submit" disabled={busy} className="rounded-xl border border-violet-400/30 px-4 py-2 text-sm font-bold text-violet-200 hover:bg-violet-400/10 disabled:opacity-50">{busy ? "Ponawiam…" : "Ponów rozliczenie"}</button>
    {message && <p role="status" className="w-full text-sm text-zinc-200">{message} {needsMfa && <Link href="/admin/bezpieczenstwo" className="underline">Potwierdź teraz</Link>}</p>}
  </form>;
}
