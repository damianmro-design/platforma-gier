"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

type Report = {
  id: string;
  createdAt: string;
  reason: string;
  evidence: string | null;
  reporterId: string;
  reporterName: string;
  reportedId: string;
  reportedName: string;
  reportedTotal: number;
  resolvedAt: string | null;
  resolution: string | null;
};

type ProfileReport = {
  id: string;
  createdAt: string;
  reason: string;
  snapshot: { displayName?: string | null; moodCustom?: string | null; about?: string | null };
  reporterId: string;
  reporterName: string;
  reportedId: string;
  reportedName: string;
  reportedTotal: number;
  resolvedAt: string | null;
  resolution: string | null;
};

const PROFILE_REASONS: Record<string, string> = {
  rude_name: "Obraźliwa nazwa",
  rude_bio: "Obraźliwy opis",
  harassment: "Nękanie lub groźby",
  other: "Inne",
};

const REASONS: Record<string, string> = {
  spam: "Spam",
  harassment: "Nękanie",
  threat: "Groźby",
  other: "Inne",
};
const box = "rounded-3xl border border-white/10 bg-white/[.035] p-5 sm:p-6";

async function authHeaders() {
  const { data: { session } } = await createPartyPlayAuthClient().auth.getSession();
  if (!session?.access_token) throw new Error("Zaloguj się kontem administratora.");
  return { Authorization: `Bearer ${session.access_token}` };
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [profileReports, setProfileReports] = useState<ProfileReport[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async (all: boolean) => {
    setError("");
    try {
      const response = await fetch(`/api/admin/reports${all ? "?all=1" : ""}`, { headers: await authHeaders(), cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? "Nie udało się pobrać zgłoszeń.");
      setReports(data.reports ?? []);
      setProfileReports(data.profileReports ?? []);
      setOpenCount(data.openCount ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się pobrać zgłoszeń.");
      setReports([]);
    }
  }, []);

  useEffect(() => { void load(showAll); }, [load, showAll]);

  async function resolve(id: string, resolution: string, kind: "message" | "profile" = "message", reset = false) {
    setBusyId(id);
    try {
      const response = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { ...(await authHeaders()), "Content-Type": "application/json" },
        body: JSON.stringify({ id, resolution, kind, reset }),
      });
      if (!response.ok) throw new Error("Nie udało się zamknąć zgłoszenia.");
      await load(showAll);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zamknąć zgłoszenia.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="min-h-screen bg-[#050713] px-4 pb-20 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="border-b border-white/10 py-6">
          <Link href="/admin" className="text-xs font-bold text-violet-300 hover:text-white">← Pulpit administratora</Link>
          <p className="mt-8 text-xs font-black uppercase tracking-[.2em] text-violet-300">Bezpieczeństwo graczy</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Zgłoszenia</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Wiadomości z zaGADAj i profile zgłoszone przez graczy. Otwarte zgłoszenia: <strong className="text-white">{openCount}</strong>.
            Zgłaszający może też sam zablokować nadawcę.
          </p>
          <label className="mt-4 inline-flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
            Pokaż też zamknięte
          </label>
        </header>

        {error && <div role="alert" className="mt-6 rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200">{error}</div>}
        {reports === null && <p className="mt-8 text-zinc-300">Wczytuję zgłoszenia…</p>}
        {reports?.length === 0 && profileReports.length === 0 && !error && <p className="mt-8 text-zinc-400">Brak zgłoszeń do przejrzenia.</p>}

        {profileReports.length > 0 && <h2 className="mt-8 text-lg font-black">Profile</h2>}
        <ul className="mt-4 space-y-4">
          {profileReports.map((r) => (
            <li key={r.id} className={box}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-amber-400/15 px-3 py-1 font-black text-amber-200">{PROFILE_REASONS[r.reason] ?? r.reason}</span>
                <span className="text-zinc-500">{new Date(r.createdAt).toLocaleString("pl-PL")}</span>
              </div>
              <div className="mt-4 space-y-1 rounded-2xl border border-white/8 bg-black/30 p-4 text-sm leading-6 text-zinc-100">
                <p><span className="text-zinc-500">Nazwa w chwili zgłoszenia:</span> {r.snapshot.displayName || "(brak)"}</p>
                {r.snapshot.moodCustom && <p><span className="text-zinc-500">Nastrój:</span> {r.snapshot.moodCustom}</p>}
                {r.snapshot.about && <p className="whitespace-pre-wrap"><span className="text-zinc-500">Opis:</span> {r.snapshot.about}</p>}
              </div>
              <p className="mt-3 text-sm text-zinc-400">
                Profil: <Link href={`/gracz/${r.reportedId}`} className="font-bold text-white underline">{r.reportedName}</Link>
                {r.reportedTotal > 1 && <span className="ml-2 text-amber-300">({r.reportedTotal} zgłoszeń łącznie)</span>}
                <br />Zgłosił(a): <Link href={`/gracz/${r.reporterId}`} className="font-bold text-zinc-200 underline">{r.reporterName}</Link>
              </p>
              {r.resolvedAt ? (
                <p className="mt-3 text-xs text-emerald-300">Zamknięte {new Date(r.resolvedAt).toLocaleString("pl-PL")}: {r.resolution}</p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button disabled={busyId === r.id} onClick={() => resolve(r.id, "Bez naruszenia", "profile")} className="rounded-xl border border-white/15 px-4 py-2 text-sm font-bold hover:bg-white/10 disabled:opacity-50">Bez naruszenia</button>
                  <button disabled={busyId === r.id} onClick={() => { if (window.confirm("Zmienić nazwę tego gracza na „Gracz” i wyczyścić jego opis?")) void resolve(r.id, "Nazwa i opis wyczyszczone", "profile", true); }} className="rounded-xl bg-violet-500 px-4 py-2 text-sm font-bold hover:brightness-110 disabled:opacity-50">Wyczyść nazwę i opis</button>
                </div>
              )}
            </li>
          ))}
        </ul>

        {(reports?.length ?? 0) > 0 && <h2 className="mt-8 text-lg font-black">Wiadomości</h2>}

        <ul className="mt-6 space-y-4">
          {reports?.map((r) => (
            <li key={r.id} className={box}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-red-400/15 px-3 py-1 font-black text-red-200">{REASONS[r.reason] ?? r.reason}</span>
                <span className="text-zinc-500">{new Date(r.createdAt).toLocaleString("pl-PL")}</span>
              </div>
              <blockquote className="mt-4 whitespace-pre-wrap rounded-2xl border border-white/8 bg-black/30 p-4 text-sm leading-6 text-zinc-100">
                {r.evidence || "(brak treści)"}
              </blockquote>
              <p className="mt-3 text-sm text-zinc-400">
                Napisał(a): <Link href={`/gracz/${r.reportedId}`} className="font-bold text-white underline">{r.reportedName}</Link>
                {r.reportedTotal > 1 && <span className="ml-2 text-amber-300">({r.reportedTotal} zgłoszeń łącznie)</span>}
                <br />Zgłosił(a): <Link href={`/gracz/${r.reporterId}`} className="font-bold text-zinc-200 underline">{r.reporterName}</Link>
              </p>
              {r.resolvedAt ? (
                <p className="mt-3 text-xs text-emerald-300">Zamknięte {new Date(r.resolvedAt).toLocaleString("pl-PL")}: {r.resolution}</p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button disabled={busyId === r.id} onClick={() => resolve(r.id, "Bez naruszenia")} className="rounded-xl border border-white/15 px-4 py-2 text-sm font-bold hover:bg-white/10 disabled:opacity-50">Bez naruszenia</button>
                  <button disabled={busyId === r.id} onClick={() => resolve(r.id, "Naruszenie – obsłużone")} className="rounded-xl bg-violet-500 px-4 py-2 text-sm font-bold hover:brightness-110 disabled:opacity-50">Naruszenie – obsłużone</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
