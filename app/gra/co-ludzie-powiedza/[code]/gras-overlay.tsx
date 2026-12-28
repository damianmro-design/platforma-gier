"use client";

import { useEffect, useRef, useState } from "react";
import { GrasSays, type GrasMood } from "@/components/gras";
import { useStandInDelay } from "@/lib/auto-step";

// „Co Wy na to?” bez prowadzącego: Graś mówi, co się dzieje, a telefon twórcy pokoju
// przechodzi dalej za prowadzącego (te same akcje, bez wglądu w odpowiedzi przed odsłonięciem).

type RoundState = { mode?: string } | undefined;
type GameSnapshot = {
  room?: { phase?: string | null };
  [key: string]: unknown;
};

const ROUND_NEXT: Record<string, { key: string; action: string; done: string[] }> = {
  round_1: { key: "round1", action: "round1Next", done: ["between"] },
  round_2: { key: "round2", action: "round2Next", done: ["reveal"] },
  round_3: { key: "round3", action: "round3Next", done: ["reveal"] },
  round_4: { key: "round4", action: "round4Next", done: ["reveal"] },
  round_5: { key: "round5", action: "round5Next", done: ["reveal"] },
  round_6: { key: "round6", action: "round6Next", done: ["reveal"] },
  round_7: { key: "round7", action: "round7Next", done: ["reveal"] },
  final: { key: "final", action: "finalNext", done: ["reveal"] },
};

const REVEAL_PAUSE_SECONDS = 12;

function grasLine(phase: string, mode: string | undefined): { title: string; text: string; mood: GrasMood } {
  const revealed = mode === "reveal" || mode === "between";
  if (phase === "poznajmy_tlum" || phase === "")
    return { title: "Rozgrzewka!", text: "Każdy odpowiada prywatnie na krótkie pytania. Ruszamy, gdy wszyscy skończą.", mood: "happy" };
  if (revealed)
    return { title: "Oto wyniki!", text: "Zobaczcie tablicę. Za chwilę następne pytanie.", mood: "happy" };
  if (phase === "round_1")
    return { title: "Co by powiedzieli ludzie?", text: "Drużyna na ruchu podaje odpowiedzi po kolei. Po 2 błędach rywale mają 1 próbę przejęcia.", mood: "tense" };
  if (phase === "round_2")
    return { title: "Co powiedziała Wasza ekipa?", text: "Zgadnij, jak odpowiedzieli Twoi znajomi w rozgrzewce.", mood: "idle" };
  if (phase === "round_3")
    return { title: "Top 5!", text: "Ułóż odpowiedzi od najpopularniejszej.", mood: "idle" };
  if (phase === "round_4")
    return { title: "Mniejszość!", text: "Wskaż odpowiedź, którą wybierze najmniej osób.", mood: "tense" };
  if (phase === "round_5")
    return { title: "Jeden z Was", text: "Zagłosuj i przewidź, kogo wskaże ekipa.", mood: "idle" };
  if (phase === "round_6")
    return { title: "Ile osób?", text: "Zgadnij, ilu z Was odpowiedziało tak samo.", mood: "idle" };
  if (phase === "round_7")
    return { title: "Pojedynek!", text: "Kapitanowie, Wasz ruch.", mood: "tense" };
  if (phase === "final")
    return { title: "Wielki finał!", text: "Przewidujcie najczęstsze odpowiedzi. Liczy się każdy punkt.", mood: "tense" };
  if (phase === "finished")
    return { title: "Koniec gry!", text: "Brawo dla zwycięzców. Zagracie jeszcze raz?", mood: "happy" };
  return { title: "Graś prowadzi teleturniej.", text: "", mood: "idle" };
}

export default function ClpGrasOverlay({ code }: { code: string }) {
  const [controls, setControls] = useState(false);
  const [auto, setAuto] = useState(false);
  const standInDelay = useStandInDelay();
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const revealSeen = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    let alive = true;
    void fetch(`/api/gra/co-ludzie-powiedza/${code}/gras`, { cache: "no-store" })
      .then((r) => r.json())
      .then((meta) => {
        if (!alive) return;
        setControls(Boolean(meta?.controls));
        setAuto(meta?.playMode === "auto");
      })
      .catch(() => undefined);
    const poll = async () => {
      try {
        const response = await fetch(`/api/gra/co-ludzie-powiedza/${code}`, { cache: "no-store" });
        if (response.ok && alive) setSnapshot((await response.json()) as GameSnapshot);
      } catch {
        // kolejna próba za chwilę
      }
    };
    void poll();
    const pollTimer = window.setInterval(poll, 2500);
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      alive = false;
      window.clearInterval(pollTimer);
      window.clearInterval(clock);
    };
  }, [code]);

  const phase = snapshot?.room?.phase ?? "";
  const step = ROUND_NEXT[phase];
  const mode = step ? (snapshot?.[step.key] as RoundState)?.mode : undefined;
  const isDone = Boolean(step && mode && step.done.includes(mode));
  const doneKey = isDone ? `${phase}:${JSON.stringify((snapshot?.[step!.key] as Record<string, unknown>)?.questionIndex ?? "")}` : null;
  if (doneKey && revealSeen.current?.key !== doneKey) revealSeen.current = { key: doneKey, at: Date.now() };
  if (!doneKey) revealSeen.current = null;
  const dueAt = revealSeen.current ? revealSeen.current.at + REVEAL_PAUSE_SECONDS * 1000 : null;
  const left = dueAt ? Math.max(0, Math.ceil((dueAt - now) / 1000)) : null;

  async function next(action: string) {
    setBusy(true);
    try {
      await fetch(`/api/gra/co-ludzie-powiedza/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
    } finally {
      setBusy(false);
    }
  }

  // Zastępstwo za telefon twórcy pokoju: po cichu, z etapem, który ten telefon widzi.
  const standIn = (action: string) =>
    void fetch(`/api/gra/co-ludzie-powiedza/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, expectedPhase: phase }),
    }).catch(() => undefined);

  // Rozgrzewka: baza sama pilnuje, czy wszyscy skończyli, więc twórca próbuje co kilka sekund.
  useEffect(() => {
    if (!auto || (phase !== "poznajmy_tlum" && phase !== "")) return;
    if (!snapshot) return;
    const timer = controls
      ? window.setInterval(() => void next("advance"), 5000)
      : window.setInterval(() => standIn("advance"), standInDelay);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, controls, phase, Boolean(snapshot)]);

  // Po odsłonięciu wyników: krótka pauza i następne pytanie / runda.
  useEffect(() => {
    if (!auto || !step || !dueAt) return;
    if (!controls) {
      // Ponawiamy, bo pojedyncza próba mogła trafić na zerwane połączenie.
      let repeat: number | undefined;
      const first = window.setTimeout(() => {
        standIn(step.action);
        repeat = window.setInterval(() => standIn(step.action), standInDelay);
      }, Math.max(0, dueAt - Date.now()) + standInDelay);
      return () => {
        window.clearTimeout(first);
        window.clearInterval(repeat);
      };
    }
    const timer = window.setTimeout(() => void next(step.action), Math.max(0, dueAt - Date.now()));
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, controls, doneKey]);

  if (!snapshot) return null;
  const line = grasLine(phase, mode);

  return (
    <section className="relative z-10 bg-[#0b1020] px-4 pt-4 text-white sm:px-6">
      <div className="mx-auto max-w-3xl rounded-[1.6rem] border border-amber-300/20 bg-[#111827] p-4">
        <GrasSays
          game="co-ludzie-powiedza"
          mood={line.mood}
          label="GRAŚ PROWADZI"
          title={line.title}
          size={76}
          aside={controls && left !== null ? <span className="text-xs font-black text-slate-500">Dalej za {left} s</span> : null}
        >
          {line.text}
        </GrasSays>
        {controls && step && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-black/25 p-3">
            <span className="mr-auto text-[11px] font-black uppercase tracking-[.16em] text-amber-300/80">STEROWANIE · TWÓRCA POKOJU</span>
            <button
              type="button"
              disabled={busy || !isDone}
              onClick={() => void next(step.action)}
              className="min-h-11 rounded-xl bg-amber-300 px-4 text-xs font-black text-slate-950 disabled:opacity-40"
            >
              Dalej →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
