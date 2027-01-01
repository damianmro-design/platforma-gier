"use client";

import { announceGameState } from "@/lib/game-state-event";
import { useStandInDelay } from "@/lib/auto-step";
import WyslijWynik from "@/components/wyslij-wynik";
import { usePoll } from "@/lib/use-poll";
import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PartyPlayAvatar } from "@/components/partyplay-avatar";
import { GrasSays, type GrasMood } from "@/components/gras";
import type {
  PpGameState,
  PpPhase,
  PpPlayer,
  PpRole,
  PpVoteCount,
} from "@/lib/pod-przykrywka";

type RoomInfo = {
  code: string;
  status: string;
  phase: string | null;
};

type HostResponse = {
  role: "host";
  room: RoomInfo;
  game: PpGameState;
};

type PlayerResponse = {
  role: "player";
  playMode?: "host" | "auto";
  /** Tryb bez prowadzącego: twórca pokoju może sterować przebiegiem (bez wglądu w hasło). */
  controls?: boolean;
  room: RoomInfo;
  player: {
    id: string;
    display_name: string;
    avatar: string;
  };
  game: PpGameState;
};

type ResponseState = HostResponse | PlayerResponse;

function avatar(id: string) {
  return <PartyPlayAvatar id={id} size={36} />;
}

function votePlayerId(item: PpVoteCount) {
  return item.playerId ?? item.player_id ?? "";
}

function votePlayerName(item: PpVoteCount) {
  return item.displayName ?? item.display_name ?? "";
}

function Shell({
  room,
  game,
  children,
}: {
  room: RoomInfo;
  game: PpGameState;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen overflow-hidden bg-[#041019] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_12%_0%,rgba(34,211,238,.16),transparent_28%),radial-gradient(circle_at_88%_18%,rgba(37,99,235,.13),transparent_28%),radial-gradient(circle_at_50%_100%,rgba(14,116,144,.13),transparent_30%)]" />
      <div className="relative z-10">
        <header className="border-b border-white/8 bg-black/20 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <div>
              <span className="block text-[9px] font-black uppercase tracking-[.22em] text-cyan-300">POD PRZYKRYWKĄ</span>
              <strong className="mt-1 block text-sm font-black">
                {game.phase === "briefing"
                  ? "TAJNE ROLE"
                  : game.phase === "checkpoint"
                    ? "PUNKT KONTROLNY"
                    : game.phase === "interrogation"
                      ? "PRZESŁUCHANIE"
                      : game.phase === "last_word"
                        ? "OSTATNIE SŁOWO"
                        : game.phase === "spotlight"
                          ? "GORĄCE KRZESŁO"
                          : game.phase === "final_defense_intro"
                            ? "PRZED FINAŁEM"
                            : game.phase === "final_defense_one" || game.phase === "final_defense_two"
                              ? "OBRONA"
                              : game.phase === "final_vote"
                                ? "FINAŁOWE GŁOSOWANIE"
                                : game.phase === "final_locked"
                                  ? "GŁOSY ZAMKNIĘTE"
                                  : game.phase === "final_accused"
                                    ? "WERDYKT GRUPY"
                                    : game.phase === "result"
                                      ? "FINAŁ"
                                      : `MISJA ${game.missionIndex}/${game.missionCount}`}
              </strong>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-right">
              <small className="block text-[7px] font-black uppercase tracking-[.15em] text-zinc-500">KOD POKOJU</small>
              <b className="kod-pokoju block text-lg font-black tracking-[.13em] text-cyan-200">{room.code}</b>
            </div>
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}

function PhaseTimer({
  startedAt,
  seconds,
  bonusSeconds = 0,
}: {
  startedAt: string;
  seconds: number;
  bonusSeconds?: number;
}) {
  const totalSeconds = seconds + bonusSeconds;
  const [left, setLeft] = useState(totalSeconds);

  useEffect(() => {
    function tick() {
      const elapsed = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
      setLeft(Math.max(0, totalSeconds - elapsed));
    }

    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [startedAt, totalSeconds]);

  const minutes = Math.floor(left / 60);
  const secs = left % 60;

  return (
    <div className="inline-flex min-w-24 items-center justify-center rounded-2xl border border-white/10 bg-black/25 px-4 py-3 font-mono text-2xl font-black tabular-nums text-white">
      {minutes}:{String(secs).padStart(2, "0")}
    </div>
  );
}

function ProgressBar({ value, max }: { value: number; max: number }) {
  const safeMax = Math.max(max, 1);
  const percent = Math.min(100, Math.max(0, (value / safeMax) * 100));
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-white/8">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-500 transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs font-bold text-zinc-500">{value}/{max}</p>
    </div>
  );
}

function PlayerGrid({
  players,
  mode,
  busy = false,
  onSkip,
}: {
  players: PpPlayer[];
  mode: "submitted" | "voted";
  busy?: boolean;
  onSkip?: (playerId: string) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {players.map((player) => {
        const completed = mode === "submitted" ? player.submitted : player.voted;
        const done = completed || player.skipped;
        return (
          <article key={player.id} className="rounded-2xl border border-white/8 bg-white/[.025] p-3">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-xl">{avatar(player.avatar)}</span>
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-black">{player.displayName}</strong>
                <span className={player.online ? "text-[9px] font-black text-emerald-300" : "text-[9px] font-black text-zinc-600"}>
                  {player.online ? "● ONLINE" : "● BRAK POŁĄCZENIA"}
                </span>
              </div>
              <span className={done ? "text-xs font-black text-emerald-300" : "text-xs font-bold text-zinc-600"}>
                {player.skipped ? "POMINIĘTY" : completed ? "✓ GOTOWE" : "czeka"}
              </span>
            </div>

            {!done && !player.online && onSkip && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onSkip(player.id)}
                className="mt-3 w-full rounded-xl border border-amber-300/20 bg-amber-300/[.07] px-3 py-2 text-[10px] font-black text-amber-200 disabled:opacity-40"
              >
                POMIŃ W TEJ FAZIE
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}

function HostCue({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-5 rounded-2xl border border-violet-300/15 bg-violet-300/[.05] p-4">
      <p className="text-[9px] font-black uppercase tracking-[.2em] text-violet-300">INSTRUKCJA PROWADZĄCEGO</p>
      <strong className="mt-1 block text-sm font-black text-white">{title}</strong>
      <div className="mt-2 text-xs font-medium leading-5 text-zinc-400">{children}</div>
    </div>
  );
}

function PlayerMissionPrompt({
  prompt,
  role,
}: {
  prompt: string;
  role: PpRole;
}) {
  const lines = prompt
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const secret =
    lines.find((line) => line.startsWith("TAJNE HASŁO:"))?.replace("TAJNE HASŁO:", "").trim() ?? "";
  const category =
    lines.find((line) => line.startsWith("KATEGORIA:"))?.replace("KATEGORIA:", "").trim() ?? "";
  const question =
    lines.find((line) => line.startsWith("PYTANIE:"))?.replace("PYTANIE:", "").trim() ?? "";

  const instruction = lines
    .filter(
      (line) =>
        !line.startsWith("TAJNE HASŁO:") &&
        !line.startsWith("KATEGORIA:") &&
        !line.startsWith("PYTANIE:"),
    )
    .join(" ");

  if (!secret && !question) {
    return (
      <p className="mt-4 whitespace-pre-line rounded-2xl border border-white/9 bg-white/[.035] p-5 text-base font-bold leading-7 text-zinc-200">
        {prompt}
      </p>
    );
  }

  const saboteur = role === "saboteur";

  return (
    <div className="mt-5 space-y-4">
      <div
        className={`rounded-2xl border p-5 ${
          saboteur
            ? "border-amber-300/20 bg-amber-300/[.07]"
            : "border-cyan-300/20 bg-cyan-300/[.07]"
        }`}
      >
        <p
          className={`text-[9px] font-black uppercase tracking-[.22em] ${
            saboteur ? "text-amber-300" : "text-cyan-300"
          }`}
        >
          TAJNE HASŁO
        </p>
        <strong className="mt-2 block break-words text-[clamp(1.35rem,7vw,1.875rem)] font-black leading-tight tracking-[-.04em]">
          {saboteur ? "???" : secret}
        </strong>
        {saboteur && category && (
          <p className="mt-2 text-xs font-black uppercase tracking-[.16em] text-amber-100/65">
            Kategoria: {category}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-white/9 bg-white/[.035] p-5">
        <p className="text-[9px] font-black uppercase tracking-[.22em] text-zinc-500">PYTANIE</p>
        <p className="mt-2 text-xl font-black leading-8 text-white">{question}</p>
      </div>

      {instruction && (
        <p
          className={`rounded-xl border px-4 py-3 text-xs font-bold leading-5 ${
            saboteur
              ? "border-amber-300/15 bg-amber-300/[.045] text-amber-100/75"
              : "border-cyan-300/15 bg-cyan-300/[.035] text-cyan-50/70"
          }`}
        >
          {instruction}
        </p>
      )}
    </div>
  );
}

function AnswerCards({ game }: { game: PpGameState }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {game.submissions.map((item) => (
        <article key={item.playerId} className="rounded-2xl border border-white/9 bg-white/[.028] p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-xl">{avatar(item.avatar)}</span>
            <strong className="text-sm font-black">{item.displayName}</strong>
          </div>
          <p className="mt-4 text-lg font-bold leading-7 text-zinc-200">„{item.answer}”</p>
        </article>
      ))}
    </div>
  );
}

function SpecialRoundBanner({
  modifier,
}: {
  modifier: "normal" | "anonymous" | "silent" | "hot_seat";
}) {
  if (modifier === "normal") return null;

  const content = {
    anonymous: {
      icon: "🕶️",
      title: "ANONIMOWE AKTA",
      copy: "Po zebraniu odpowiedzi ich autorzy zostaną ukryci. Najpierw oceniacie treść, dopiero później poznacie nazwiska.",
    },
    silent: {
      icon: "🤫",
      title: "CICHA RUNDA",
      copy: "Po zebraniu odpowiedzi nie będzie dyskusji. Zobaczycie je i od razu przejdziecie do tajnego głosowania.",
    },
    hot_seat: {
      icon: "🔥",
      title: "GORĄCE KRZESŁO",
      copy: "Po dyskusji jedna z najbardziej podejrzanych osób dostanie 30 sekund solo na odpowiedź przed głosowaniem.",
    },
  }[modifier];

  return (
    <div className="mt-4 rounded-2xl border border-violet-300/20 bg-violet-300/[.06] p-4">
      <div className="flex items-start gap-3">
        <span className="text-2xl">{content.icon}</span>
        <div>
          <p className="text-[9px] font-black uppercase tracking-[.2em] text-violet-300">{content.title}</p>
          <p className="mt-1 text-xs font-bold leading-5 text-zinc-300">{content.copy}</p>
        </div>
      </div>
    </div>
  );
}

function SuspicionSpotlight({ data }: { data: PpVoteCount[] }) {
  const highest = Math.max(...data.map((item) => Number(item.votes) || 0), 0);
  if (highest <= 0) return null;

  const leaders = data.filter((item) => Number(item.votes) === highest);
  const names = leaders.map(votePlayerName).filter(Boolean);

  return (
    <div className="mb-4 rounded-2xl border border-amber-300/18 bg-amber-300/[.055] p-4">
      <span className="text-[9px] font-black uppercase tracking-[.2em] text-amber-300">
        {leaders.length === 1 ? "NA CELOWNIKU" : "REMIS PODEJRZEŃ"}
      </span>
      <strong className="mt-1 block text-xl font-black">
        {names.join(", ")}
      </strong>
      <p className="mt-1 text-xs font-bold text-zinc-500">
        {highest} {highest === 1 ? "głos" : highest < 5 ? "głosy" : "głosów"} w tej misji
      </p>
    </div>
  );
}

function SuspicionBars({ data }: { data: PpVoteCount[] }) {
  const max = Math.max(...data.map((item) => Number(item.votes) || 0), 1);
  return (
    <div className="space-y-3">
      {data.map((item) => {
        const votes = Number(item.votes) || 0;
        return (
          <div key={votePlayerId(item)} className="rounded-2xl border border-white/8 bg-white/[.025] p-4">
            <div className="flex items-center gap-3">
              <span className="text-xl">{avatar(item.avatar)}</span>
              <strong className="min-w-0 flex-1 truncate text-sm font-black">{votePlayerName(item)}</strong>
              <b className="text-lg font-black text-cyan-200">{votes}</b>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/8">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-blue-500" style={{ width: `${(votes / max) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FinalDefenderCard({
  name,
  avatarId,
  votes,
  label,
}: {
  name: string | null;
  avatarId: string | null;
  votes: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/25 p-4 text-left">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[.04] text-3xl">
        {avatar(avatarId ?? "")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-black uppercase tracking-[.18em] text-amber-300">{label}</p>
        <strong className="block truncate text-xl font-black">{name ?? "Gracz"}</strong>
      </div>
      <div className="rounded-xl border border-white/8 bg-white/[.035] px-3 py-2 text-center">
        <b className="block text-lg font-black text-cyan-200">{votes}</b>
        <span className="text-[8px] font-black uppercase tracking-[.12em] text-zinc-600">podejrzeń</span>
      </div>
    </div>
  );
}

function HostGame({
  data,
  busy,
  error,
  onAdvance,
  onExtend,
  onSkip,
}: {
  data: HostResponse;
  busy: boolean;
  error: string;
  onAdvance: () => void;
  onExtend: () => void;
  onSkip: (playerId: string) => void;
}) {
  const { room, game } = data;
  const readyToAdvance =
    game.phase === "mission"
      ? game.submittedCount + game.skippedCount === game.playerCount
      : game.phase === "suspicion" || game.phase === "final_vote"
        ? game.votedCount + game.skippedCount === game.playerCount
        : true;

  if (game.phase === "result" && game.result) {
    return (
      <Shell room={room} game={game}>
        <section className="mx-auto max-w-5xl px-5 py-12 text-center">
          <span className="text-6xl">{game.result.caught ? "🕵️‍♂️" : "🕶️"}</span>
          <p className="mt-5 text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">TO BYŁA OSOBA POD PRZYKRYWKĄ</p>
          <h1 className="mt-3 text-5xl font-black tracking-[-.06em] sm:text-7xl">{game.result.saboteurName}</h1>
          <p className={`mx-auto mt-5 max-w-2xl text-xl font-black ${game.result.caught ? "text-emerald-300" : "text-amber-300"}`}>
            {game.result.caught ? "Grupa rozpracowała Oszusta." : "Oszust utrzymał przykrywkę i wygrywa."}
          </p>
          {!game.result.caught && (
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-zinc-500">Remis na pierwszym miejscu również oznacza ucieczkę Oszusta.</p>
          )}
          <div className="mx-auto mt-10 max-w-3xl text-left">
            <p className="mb-3 text-[10px] font-black uppercase tracking-[.22em] text-zinc-500">FINAŁOWE GŁOSY</p>
            <SuspicionBars data={game.result.finalVotes} />
          </div>

          {game.result.secretOrder && (
            <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-5 text-left">
              <p className="text-[9px] font-black uppercase tracking-[.22em] text-amber-300">TAJNY ROZKAZ OSZUSTA</p>
              <p className="mt-2 text-sm font-bold leading-6 text-zinc-200">{game.result.secretOrder}</p>
            </div>
          )}
        </section>
      </Shell>
    );
  }

  return (
    <Shell room={room} game={game}>
      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {game.phase === "briefing" && (
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-cyan-300/15 bg-black/25 p-7 text-center sm:p-10">
            <span className="text-5xl">🔐</span>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.25em] text-cyan-300">TAJNE ROLE ROZDANE</p>
            <h1 className="mt-3 text-4xl font-black tracking-[-.055em] sm:text-5xl">Każdy sprawdza swój telefon.</h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-zinc-400">
              W grupie jest dokładnie 1 Oszust. W każdej misji Agenci poznają tajne hasło, a Oszust zobaczy tylko jego kategorię i to samo pytanie. Prowadzący nie zna tożsamości Oszusta.
            </p>
            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-7 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              {busy ? "CHWILA…" : "ROZPOCZNIJ MISJĘ 1 →"}
            </button>
          </div>
        )}

        {game.phase === "checkpoint" && (
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-amber-300/20 bg-amber-300/[.055] p-7 text-center sm:p-10">
            <span className="text-6xl">🚨</span>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.28em] text-amber-300">PUNKT KONTROLNY AKTYWNY</p>
            <h1 className="mt-3 text-4xl font-black tracking-[-.055em] sm:text-5xl">Po 3 misjach ktoś trafia na przesłuchanie.</h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-zinc-400">
              System wybrał osobę z najwyższym łącznym poziomem podejrzeń. To nie oznacza, że jest Oszustem.
            </p>

            <div className="mx-auto mt-7 flex max-w-md items-center gap-4 rounded-2xl border border-white/10 bg-black/25 p-4 text-left">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[.04] text-3xl">
                {avatar(game.twist.interrogationPlayerAvatar ?? "")}
              </span>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[.18em] text-zinc-500">NA CELOWNIKU</p>
                <strong className="text-xl font-black">{game.twist.interrogationPlayerName ?? "Gracz"}</strong>
              </div>
            </div>

            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-7 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              ROZPOCZNIJ PRZESŁUCHANIE →
            </button>
          </div>
        )}

        {game.phase === "interrogation" && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-red-300/20 bg-red-300/[.045] p-7 sm:p-10">
            <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.25em] text-red-300">PRZESŁUCHANIE</p>
                <h1 className="mt-2 text-4xl font-black tracking-[-.055em]">
                  {game.twist.interrogationPlayerName ?? "Gracz"} odpowiada.
                </h1>
              </div>
              <PhaseTimer startedAt={game.phaseStartedAt} seconds={45} bonusSeconds={game.phaseTimeBonusSeconds} />
            </div>

            <div className="mt-7 rounded-2xl border border-white/10 bg-black/25 p-6">
              <p className="text-[9px] font-black uppercase tracking-[.2em] text-zinc-500">PYTANIE</p>
              <p className="mt-3 text-2xl font-black leading-9 text-white">
                {game.twist.interrogationQuestion ?? "Wyjaśnij swoje dotychczasowe decyzje."}
              </p>
            </div>

            <p className="mt-5 text-sm leading-6 text-zinc-400">
              Tylko przesłuchiwana osoba odpowiada. Reszta słucha, nie przerywa i zapamiętuje szczegóły.
            </p>

            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 w-full rounded-2xl bg-gradient-to-r from-red-300 to-orange-400 px-6 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              PRZEJDŹ DO OSTATNIEGO SŁOWA →
            </button>
          </div>
        )}

        {game.phase === "last_word" && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-violet-300/20 bg-violet-300/[.045] p-7 text-center sm:p-10">
            <span className="text-5xl">🎙️</span>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[.25em] text-violet-300">OSTATNIE SŁOWO</p>
            <h1 className="mt-3 text-4xl font-black tracking-[-.055em]">
              {game.twist.interrogationPlayerName ?? "Gracz"} ma 30 sekund na obronę.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-zinc-400">
              Bez pytań i bez przerywania. Może wskazać trop, obronić swoje odpowiedzi albo skierować uwagę na kogoś innego.
            </p>
            <div className="mt-6"><PhaseTimer startedAt={game.phaseStartedAt} seconds={30} bonusSeconds={game.phaseTimeBonusSeconds} /></div>
            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 rounded-2xl bg-gradient-to-r from-violet-300 to-fuchsia-400 px-7 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              ROZPOCZNIJ MISJĘ 4 →
            </button>
          </div>
        )}

        {game.phase === "spotlight" && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-orange-300/20 bg-orange-300/[.05] p-7 sm:p-10">
            <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.25em] text-orange-300">GORĄCE KRZESŁO AKTYWNE</p>
                <h1 className="mt-2 text-4xl font-black tracking-[-.055em]">
                  {game.twist.spotlightPlayerName ?? "Gracz"} odpowiada solo.
                </h1>
              </div>
              <PhaseTimer startedAt={game.phaseStartedAt} seconds={30} bonusSeconds={game.phaseTimeBonusSeconds} />
            </div>

            <div className="mt-7 flex items-center gap-4 rounded-2xl border border-white/10 bg-black/25 p-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[.04] text-3xl">
                {avatar(game.twist.spotlightPlayerAvatar ?? "")}
              </span>
              <p className="text-left text-xl font-black leading-8">
                {game.twist.spotlightQuestion ?? "Powiedz, co w tej rundzie wzbudziło Twoje największe podejrzenia."}
              </p>
            </div>

            <p className="mt-5 text-sm leading-6 text-zinc-400">
              Pozostali nie przerywają. Po 30 sekundach przechodzicie od razu do głosowania.
            </p>

            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 w-full rounded-2xl bg-gradient-to-r from-orange-300 to-amber-400 px-6 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              PRZEJDŹ DO GŁOSOWANIA →
            </button>
          </div>
        )}

        {game.phase === "final_defense_intro" && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-amber-300/20 bg-amber-300/[.05] p-7 text-center sm:p-10">
            <span className="text-6xl">⚖️</span>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.28em] text-amber-300">PRZED OSTATNIM GŁOSOWANIEM</p>
            <h1 className="mt-3 text-4xl font-black tracking-[-.055em] sm:text-5xl">2 najbardziej podejrzane osoby dostają głos.</h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-zinc-400">
              To tylko wynik 5 rund podejrzeń, nie lista finalistów. Po obronach każdy nadal będzie mógł zagłosować na dowolną osobę.
            </p>

            <div className="mx-auto mt-7 grid max-w-3xl gap-3 md:grid-cols-2">
              <FinalDefenderCard
                name={game.twist.finalDefenderOneName}
                avatarId={game.twist.finalDefenderOneAvatar}
                votes={Number(game.cumulativeSuspicion.find((item) => votePlayerId(item) === game.twist.finalDefenderOneId)?.votes ?? 0)}
                label="1. NA CELOWNIKU"
              />
              <FinalDefenderCard
                name={game.twist.finalDefenderTwoName}
                avatarId={game.twist.finalDefenderTwoAvatar}
                votes={Number(game.cumulativeSuspicion.find((item) => votePlayerId(item) === game.twist.finalDefenderTwoId)?.votes ?? 0)}
                label="2. NA CELOWNIKU"
              />
            </div>

            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-7 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              PIERWSZA OBRONA →
            </button>
          </div>
        )}

        {(game.phase === "final_defense_one" || game.phase === "final_defense_two") && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-fuchsia-300/20 bg-fuchsia-300/[.045] p-7 sm:p-10">
            <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.25em] text-fuchsia-300">
                  {game.phase === "final_defense_one" ? "OBRONA 1/2" : "OBRONA 2/2"}
                </p>
                <h1 className="mt-2 text-4xl font-black tracking-[-.055em]">
                  {game.phase === "final_defense_one"
                    ? game.twist.finalDefenderOneName ?? "Gracz"
                    : game.twist.finalDefenderTwoName ?? "Gracz"}
                </h1>
              </div>
              <PhaseTimer startedAt={game.phaseStartedAt} seconds={30} bonusSeconds={game.phaseTimeBonusSeconds} />
            </div>

            <div className="mt-7 rounded-2xl border border-white/10 bg-black/25 p-6">
              <p className="text-[9px] font-black uppercase tracking-[.2em] text-zinc-500">30 SEKUND BEZ PRZERYWANIA</p>
              <p className="mt-3 text-xl font-black leading-8 text-white">
                Wyjaśnij swoje najbardziej podejrzane decyzje, wskaż najmocniejszy trop przeciw komuś innemu i powiedz grupie, dlaczego nie powinna głosować na Ciebie.
              </p>
            </div>

            <p className="mt-5 text-sm leading-6 text-zinc-400">
              Pozostali tylko słuchają. Nie ma pytań ani dyskusji do momentu zakończenia obu obron.
            </p>

            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 w-full rounded-2xl bg-gradient-to-r from-fuchsia-300 to-violet-400 px-6 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              {game.phase === "final_defense_one" ? "DRUGA OBRONA →" : "OTWÓRZ FINAŁOWE GŁOSOWANIE →"}
            </button>
          </div>
        )}

        {game.phase === "final_locked" && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-cyan-300/20 bg-cyan-300/[.045] p-8 text-center sm:p-12">
            <span className="text-6xl">🔒</span>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.28em] text-cyan-300">GŁOSY ZOSTAŁY ZAMKNIĘTE</p>
            <h1 className="mt-3 text-5xl font-black tracking-[-.06em] sm:text-6xl">Decyzji nie można już zmienić.</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-400">
              Nie pokazujemy jeszcze ani wyniku głosowania, ani roli żadnej osoby. Zbierz uwagę wszystkich na wspólnym ekranie.
            </p>
            <HostCue title="Zbuduj chwilę napięcia przed werdyktem.">
              Poczekaj kilka sekund, upewnij się, że wszyscy patrzą na ekran, a potem pokaż osobę wskazaną przez grupę.
            </HostCue>
            <button type="button" disabled={busy} onClick={onAdvance} className="mt-4 rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-8 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              POKAŻ WERDYKT GRUPY →
            </button>
          </div>
        )}

        {game.phase === "final_accused" && (
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-amber-300/20 bg-amber-300/[.05] p-8 text-center sm:p-12">
            <span className="text-6xl">{game.twist.finalTie ? "⚖️" : "🎯"}</span>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.28em] text-amber-300">WERDYKT GRUPY</p>
            {game.twist.finalTie ? (
              <>
                <h1 className="mt-3 text-5xl font-black tracking-[-.06em] sm:text-6xl">Nie ma jednej wskazanej osoby.</h1>
                <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-400">
                  Na pierwszym miejscu jest remis. Zgodnie z zasadami taki wynik działa na korzyść Oszusta.
                </p>
              </>
            ) : (
              <>
                <div className="mx-auto mt-7 grid h-24 w-24 place-items-center rounded-[2rem] border border-white/10 bg-black/25 text-5xl">
                  {avatar(game.twist.finalAccusedPlayerAvatar ?? "")}
                </div>
                <h1 className="mt-5 text-6xl font-black tracking-[-.065em] sm:text-7xl">
                  {game.twist.finalAccusedPlayerName ?? "Gracz"}
                </h1>
                <p className="mx-auto mt-4 max-w-2xl text-xl font-black text-zinc-300">
                  To tę osobę grupa wskazała jako Oszusta.
                </p>
              </>
            )}

            <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-white/10 bg-black/25 p-6">
              <p className="text-[10px] font-black uppercase tracking-[.22em] text-zinc-500">OSTATNIE PYTANIE</p>
              <p className="mt-2 text-3xl font-black">Czy grupa miała rację?</p>
            </div>

            <button type="button" disabled={busy} onClick={onAdvance} className="mt-7 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-8 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
              ODKRYJ PRAWDZIWEGO OSZUSTA →
            </button>
          </div>
        )}

        {game.phase !== "briefing" &&
          game.phase !== "checkpoint" &&
          game.phase !== "interrogation" &&
          game.phase !== "last_word" &&
          game.phase !== "spotlight" &&
          game.phase !== "final_defense_intro" &&
          game.phase !== "final_defense_one" &&
          game.phase !== "final_defense_two" &&
          game.phase !== "final_locked" &&
          game.phase !== "final_accused" &&
          game.mission && (
          <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
            <div className="min-w-0 space-y-5">
              <section className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6 sm:p-7">
                <span className="text-[9px] font-black uppercase tracking-[.22em] text-cyan-300">{game.mission.category}</span>
                <h1 className="mt-2 text-3xl font-black tracking-[-.05em] sm:text-4xl">{game.mission.title}</h1>
                <p className="mt-4 whitespace-pre-line text-base font-medium leading-7 text-zinc-400">{game.mission.briefing}</p>
                <SpecialRoundBanner modifier={game.mission.modifier} />
              </section>

              {game.phase === "mission" && (
                <section className="rounded-[1.75rem] border border-white/10 bg-white/[.025] p-6">
                  <HostCue title="Najpierw cisza i telefony.">
                    Powiedz: „Agenci widzą tajne hasło. Oszust zna tylko kategorię. Każdy odpowiada sam i nie zdradza hasła, dopóki wszyscy nie skończą.”
                  </HostCue>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <span className="text-[9px] font-black uppercase tracking-[.2em] text-zinc-500">ODPOWIEDZI</span>
                      <h2 className="mt-1 text-2xl font-black">
                        {game.submittedCount + game.skippedCount}/{game.playerCount} rozliczonych
                      </h2>
                    </div>
                  </div>
                  <div className="mt-4"><ProgressBar value={game.submittedCount + game.skippedCount} max={game.playerCount} /></div>
                  <div className="mt-5">
                    <PlayerGrid players={game.players} mode="submitted" busy={busy} onSkip={onSkip} />
                  </div>
                  {game.players.some((player) => !player.online && !player.submitted && !player.skipped) && (
                    <p className="mt-4 rounded-xl border border-amber-300/15 bg-amber-300/[.06] px-4 py-3 text-xs font-bold leading-5 text-amber-100/80">
                      Jeśli ktoś stracił internet, daj mu chwilę na powrót kodem odzyskiwania. Gdy nie wraca, możesz pominąć go tylko w tej fazie.
                    </p>
                  )}
                  <button type="button" disabled={busy || !readyToAdvance} onClick={onAdvance} className="mt-6 w-full rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-6 py-4 text-sm font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-35">
                    {readyToAdvance
                      ? game.mission.modifier === "silent"
                        ? "OTWÓRZ CICHĄ RUNDĘ →"
                        : "POKAŻ ODPOWIEDZI →"
                      : "CZEKAJ NA WSZYSTKICH"}
                  </button>
                </section>
              )}

              {(game.phase === "evidence" || game.phase === "suspicion" || game.phase === "suspicion_result" || game.phase === "final_vote") && (
                <section>
                  <p className="mb-3 text-[9px] font-black uppercase tracking-[.22em] text-zinc-500">DOWODY Z TEJ MISJI</p>
                  <AnswerCards game={game} />
                </section>
              )}
            </div>

            <aside className="min-w-0">
              {game.phase === "evidence" && (
                <div className="rounded-[1.75rem] border border-cyan-300/15 bg-cyan-300/[.05] p-6">
                  <HostCue title={game.mission.modifier === "anonymous" ? "Rozmawiajcie tylko o treści." : "2 minuty na rozmowę."}>
                    {game.mission.modifier === "anonymous"
                      ? "Nie zdradzaj autorów. Pozwól grupie ocenić odpowiedzi bez sugerowania się osobą."
                      : "Najpierw daj grupie rozmawiać samodzielnie. Jeśli zapadnie cisza, użyj jednego z pytań pomocniczych poniżej."}
                  </HostCue>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-3xl">{game.mission.modifier === "anonymous" ? "🕶️" : "💬"}</span>
                    <div className="flex items-center gap-2">
                      <PhaseTimer startedAt={game.phaseStartedAt} seconds={120} bonusSeconds={game.phaseTimeBonusSeconds} />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onExtend}
                        className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-[10px] font-black text-zinc-300 disabled:opacity-40"
                      >
                        +60 s
                      </button>
                    </div>
                  </div>
                  <h2 className="mt-4 text-2xl font-black">
                    {game.mission.modifier === "anonymous" ? "Dyskusja bez nazwisk" : "Dyskusja"}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    {game.mission.modifier === "anonymous"
                      ? "Autorzy odpowiedzi są ukryci. Rozmawiajcie tylko o treści i argumentach. Nazwiska poznacie dopiero przy głosowaniu."
                      : "Pytajcie o tok myślenia. Oszust może kłamać, tłumaczyć się i odwracać podejrzenia."}
                  </p>

                  {game.mission.modifier !== "anonymous" && game.mission.discussionPrompts.length > 0 && (
                    <div className="mt-5 rounded-2xl border border-white/9 bg-black/20 p-4 text-left">
                      <p className="text-[9px] font-black uppercase tracking-[.2em] text-cyan-300">PYTANIA, GDY DYSKUSJA SIADA</p>
                      <div className="mt-3 space-y-2">
                        {game.mission.discussionPrompts.map((prompt, index) => (
                          <button
                            key={prompt}
                            type="button"
                            className="block w-full rounded-xl border border-white/8 bg-white/[.025] px-3 py-3 text-left text-xs font-bold leading-5 text-zinc-300"
                          >
                            <span className="mr-2 text-cyan-300">{index + 1}.</span>
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button type="button" disabled={busy} onClick={onAdvance} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-5 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
                    {game.mission.modifier === "anonymous"
                      ? "UJAWNIJ AUTORÓW I GŁOSUJ →"
                      : game.mission.modifier === "hot_seat"
                        ? "GORĄCE KRZESŁO →"
                        : "PRZEJDŹ DO TYPOWANIA →"}
                  </button>
                </div>
              )}

              {game.phase === "suspicion" && (
                <div className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6">
                  <HostCue title="Telefony w dłoń. Bez konsultowania głosu.">
                    Powiedz: „Każdy wskazuje teraz 1 osobę. Nie mówimy na głos, na kogo głosujemy.”
                  </HostCue>

                  <span className="text-3xl">{game.mission.modifier === "silent" ? "🤫" : "🗳️"}</span>
                  <h2 className="mt-4 text-2xl font-black">
                    {game.mission.modifier === "silent" ? "Cicha runda. Głosujcie." : "Kto jest podejrzany?"}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    {game.mission.modifier === "silent"
                      ? "Bez dyskusji. Przeczytajcie odpowiedzi i każdy w ciszy wybiera 1 podejrzaną osobę."
                      : game.mission.modifier === "anonymous"
                        ? "Autorzy odpowiedzi zostali ujawnieni. Bez kolejnej dyskusji, każdy oddaje anonimowy głos."
                        : "Każdy wybiera 1 osobę na swoim telefonie. Głosy są anonimowe."}
                  </p>
                  <div className="mt-5"><ProgressBar value={game.votedCount + game.skippedCount} max={game.playerCount} /></div>
                  <div className="mt-5">
                    <PlayerGrid players={game.players} mode="voted" busy={busy} onSkip={onSkip} />
                  </div>
                  <button type="button" disabled={busy || !readyToAdvance} onClick={onAdvance} className="mt-6 w-full rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-5 py-4 text-sm font-black text-slate-950 disabled:opacity-35">
                    {readyToAdvance ? "POKAŻ PODEJRZENIA →" : "CZEKAJ NA WSZYSTKICH"}
                  </button>
                </div>
              )}

              {game.phase === "suspicion_result" && (
                <div className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6">
                  <span className="text-3xl">🔎</span>
                  <h2 className="mt-4 text-2xl font-black">Poziom podejrzeń</h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">Widzicie sumę głosów, ale nie to, kto na kogo zagłosował.</p>
                  <div className="mt-5">
                    <SuspicionSpotlight data={game.suspicion} />
                    <p className="mb-3 text-[9px] font-black uppercase tracking-[.18em] text-zinc-500">GŁOSY Z TEJ MISJI</p>
                    <SuspicionBars data={game.suspicion} />
                  </div>

                  {game.missionIndex > 1 && (
                    <div className="mt-6 border-t border-white/8 pt-5">
                      <p className="mb-3 text-[9px] font-black uppercase tracking-[.18em] text-cyan-300">
                        AKTA PODEJRZEŃ · ŁĄCZNIE PO {game.missionIndex} MISJACH
                      </p>
                      <SuspicionBars data={game.cumulativeSuspicion} />
                    </div>
                  )}

                  <button type="button" disabled={busy} onClick={onAdvance} className="mt-6 w-full rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-5 py-4 text-sm font-black text-slate-950 disabled:opacity-50">
                    {game.missionIndex >= game.missionCount ? "PRZEJDŹ DO OBRON →" : `MISJA ${game.missionIndex + 1} →`}
                  </button>
                </div>
              )}

              {game.phase === "final_vote" && (
                <div className="rounded-[1.75rem] border border-amber-300/20 bg-amber-300/[.05] p-6">
                  <span className="text-3xl">🎯</span>
                  <h2 className="mt-4 text-2xl font-black">Ostatnia decyzja</h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    Obrony zakończone. Każdy wskazuje 1 osobę, którą uważa za Oszusta. Można zagłosować na dowolnego gracza, nie tylko na osoby, które się broniły.
                  </p>
                  <div className="mt-5 rounded-2xl border border-white/8 bg-black/20 p-4">
                    <p className="mb-3 text-[9px] font-black uppercase tracking-[.18em] text-amber-300">AKTA PODEJRZEŃ Z 5 MISJI</p>
                    <SuspicionBars data={game.cumulativeSuspicion} />
                  </div>
                  <div className="mt-5"><ProgressBar value={game.votedCount + game.skippedCount} max={game.playerCount} /></div>
                  <div className="mt-5">
                    <PlayerGrid players={game.players} mode="voted" busy={busy} onSkip={onSkip} />
                  </div>
                  <button type="button" disabled={busy || !readyToAdvance} onClick={onAdvance} className="mt-6 w-full rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 py-4 text-sm font-black text-slate-950 disabled:opacity-35">
                    {readyToAdvance ? "ZAMKNIJ GŁOSOWANIE →" : "CZEKAJ NA WSZYSTKICH"}
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}

        {error && <div className="mx-auto mt-5 max-w-4xl rounded-2xl border border-red-400/25 bg-red-400/10 p-4 text-sm font-bold text-red-200">{error}</div>}
      </section>
    </Shell>
  );
}

function RoleCard({ role }: { role: PpRole }) {
  const saboteur = role === "saboteur";
  return (
    <div className={`rounded-[2rem] border p-7 text-center ${saboteur ? "border-amber-300/20 bg-amber-300/[.05]" : "border-cyan-300/20 bg-cyan-300/[.05]"}`}>
      <span className="text-6xl">{saboteur ? "🕶️" : "🛡️"}</span>
      <p className={`mt-5 text-[10px] font-black uppercase tracking-[.28em] ${saboteur ? "text-amber-300" : "text-cyan-300"}`}>TWOJA TAJNA ROLA</p>
      <h1 className="mt-3 text-4xl font-black tracking-[-.055em]">{saboteur ? "OSZUST" : "AGENT"}</h1>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-zinc-400">
        {saboteur
          ? "W każdej misji Agenci znają tajne hasło. Ty zobaczysz tylko kategorię i to samo pytanie. Odpowiadaj tak, jakbyś znał hasło, obserwuj innych i nie daj się zdemaskować."
          : "W każdej misji poznasz tajne hasło. Odpowiadaj tak, żeby było widać, że je znasz, ale nie zdradzaj go wprost. Szukaj osoby, która odpowiada bez prawdziwego kontekstu."}
      </p>
      <p className="mt-5 rounded-xl border border-white/8 bg-black/20 px-4 py-3 text-xs font-black text-zinc-500">Nie pokazuj tego ekranu innym.</p>
    </div>
  );
}

function VotePicker({
  game,
  busy,
  voteType,
  onVote,
}: {
  game: PpGameState;
  busy: boolean;
  voteType: "suspicion" | "final";
  onVote: (playerId: string, voteType: "suspicion" | "final") => void;
}) {
  const me = game.currentPlayer;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {game.players.filter((player) => player.id !== me?.id).map((player) => {
        const active = me?.voteTargetId === player.id;
        return (
          <button
            key={player.id}
            type="button"
            disabled={busy}
            onClick={() => onVote(player.id, voteType)}
            className={`flex min-h-16 items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[.99] ${active ? "border-cyan-300/50 bg-cyan-300/10" : "border-white/9 bg-white/[.025]"}`}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-xl">{avatar(player.avatar)}</span>
            <strong className="min-w-0 flex-1 truncate text-sm font-black">{player.displayName}</strong>
            {active && <span className="text-cyan-300">✓</span>}
          </button>
        );
      })}
    </div>
  );
}


// Tryb bez prowadzącego: kiedy Graś sam przechodzi dalej.
// seconds = czas fazy (jak licznik u prowadzącego), delay = krótka pauza na przeczytanie,
// waitAll = czekamy, aż wszyscy odpowiedzą lub zagłosują.
const AUTO_FLOW: Partial<Record<PpPhase, { seconds?: number; delay?: number; waitAll?: "answers" | "votes" }>> = {
  briefing: { delay: 25 },
  mission: { waitAll: "answers" },
  evidence: { seconds: 120 },
  spotlight: { seconds: 30 },
  suspicion: { waitAll: "votes" },
  suspicion_result: { delay: 15 },
  checkpoint: { delay: 12 },
  interrogation: { seconds: 45 },
  last_word: { seconds: 30 },
  final_defense_intro: { delay: 12 },
  final_defense_one: { seconds: 30 },
  final_defense_two: { seconds: 30 },
  final_vote: { waitAll: "votes" },
  final_locked: { delay: 8 },
  final_accused: { delay: 12 },
};

function autoAdvanceAt(game: PpGameState): number | null {
  const flow = AUTO_FLOW[game.phase];
  if (!flow) return null;
  const started = new Date(game.phaseStartedAt).getTime();
  if (flow.seconds) return started + (flow.seconds + (game.phaseTimeBonusSeconds ?? 0)) * 1000;
  if (flow.delay) return started + flow.delay * 1000;
  const done = flow.waitAll === "answers" ? game.submittedCount : game.votedCount;
  return done + game.skippedCount >= game.playerCount && game.playerCount > 0 ? Date.now() + 2500 : null;
}

function playerName(game: PpGameState, id: string | null) {
  return game.players.find((p) => p.id === id)?.displayName ?? "";
}

function grasLine(game: PpGameState): { title: string; text?: string; mood: GrasMood } {
  const t = game.twist;
  const mission = `Misja ${game.missionIndex}/${game.missionCount}`;
  switch (game.phase) {
    case "briefing":
      return { title: "Sprawdźcie swoje role!", text: "Nikomu nie pokazujcie telefonu. Jedna osoba jest Oszustem.", mood: "happy" };
    case "mission":
      return { title: `${mission}: odpowiedzcie na telefonach.`, text: `Gotowe ${game.submittedCount}/${game.playerCount}. Oszust zna tylko kategorię, Agenci znają hasło.`, mood: "idle" };
    case "evidence":
      return { title: "Odpowiedzi na stole! 2 minuty rozmowy.", text: "Kto odpowiedział zbyt ogólnie? Nie zdradzajcie hasła wprost.", mood: "tense" };
    case "spotlight":
      return { title: `${t.spotlightPlayerName ?? "Wybrana osoba"} w centrum uwagi.`, text: "30 sekund na odpowiedź na dodatkowe pytanie.", mood: "tense" };
    case "suspicion":
      return { title: "Tajne głosowanie!", text: `Wskaż najbardziej podejrzaną osobę. Głosy ${game.votedCount}/${game.playerCount}.`, mood: "idle" };
    case "suspicion_result":
      return { title: "Oto wyniki podejrzeń…", text: "Zobaczcie, na kogo padło najwięcej głosów.", mood: "tense" };
    case "checkpoint":
      return { title: "Punkt kontrolny!", text: "Najbardziej podejrzana osoba idzie na przesłuchanie.", mood: "tense" };
    case "interrogation":
      return { title: `${t.interrogationPlayerName ?? "Podejrzany"} na przesłuchaniu.`, text: "45 sekund na odpowiedź na pytanie śledczych.", mood: "tense" };
    case "last_word":
      return { title: `${t.interrogationPlayerName ?? "Podejrzany"}, Twoje ostatnie słowo.`, text: "30 sekund. Reszta słucha.", mood: "tense" };
    case "final_defense_intro":
      return { title: "Wielki finał!", text: "Dwie najbardziej podejrzane osoby bronią się po 30 sekund.", mood: "happy" };
    case "final_defense_one":
    case "final_defense_two":
      return { title: `Broni się ${playerName(game, t.activeFinalDefenderId) || "podejrzany"}.`, text: "30 sekund obrony. Potem ostatnie głosowanie.", mood: "tense" };
    case "final_vote":
      return { title: "Ostatnie głosowanie: kto jest Oszustem?", text: `Głosy ${game.votedCount}/${game.playerCount}.`, mood: "tense" };
    case "final_locked":
      return { title: "Głosy zamknięte…", text: "Za chwilę poznacie werdykt.", mood: "tense" };
    case "final_accused":
      return { title: `Grupa wskazała: ${t.finalAccusedPlayerName ?? "?"}.`, text: "Czy to naprawdę Oszust?", mood: "tense" };
    default:
      return { title: "Graś czuwa nad grą.", mood: "idle" };
  }
}

function GrasPanel({
  game,
  controls,
  busy,
  onAdvance,
  onExtend,
  onSkip,
}: {
  game: PpGameState;
  controls: boolean;
  busy: boolean;
  onAdvance: () => void;
  onExtend: () => void;
  onSkip: (playerId: string) => void;
}) {
  const line = grasLine(game);
  const flow = AUTO_FLOW[game.phase];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);
  const at = autoAdvanceAt(game);
  const left = at ? Math.max(0, Math.ceil((at - now) / 1000)) : null;
  const waitingFor =
    flow?.waitAll
      ? game.players.filter((p) => !p.skipped && !(flow.waitAll === "answers" ? p.submitted : p.voted))
      : [];
  const offline = waitingFor.filter((p) => !p.online);
  const skipButtons = offline.map((p) => (
    <button key={p.id} type="button" disabled={busy} onClick={() => onSkip(p.id)} className="min-h-11 rounded-xl border border-amber-300/25 bg-amber-300/[.06] px-4 text-xs font-black text-amber-100 disabled:opacity-50">
      Pomiń: {p.displayName} (offline)
    </button>
  ));

  return (
    <div className="mb-6 rounded-[1.75rem] border border-cyan-300/15 bg-[#06151e] p-4 sm:p-5">
      <GrasSays
        game="pod-przykrywka"
        mood={line.mood}
        label="GRAŚ PROWADZI"
        title={line.title}
        size={84}
        aside={
          left !== null && flow && !flow.waitAll ? (
            <span className="text-xs font-black text-slate-500">Dalej za {left} s</span>
          ) : null
        }
      >
        {line.text}
      </GrasSays>

      {controls && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
          <p className="text-[11px] font-black uppercase tracking-[.16em] text-cyan-300/80">STEROWANIE · TWÓRCA POKOJU</p>
          <p className="mt-1 text-xs leading-5 text-zinc-400">
            Graś przechodzi dalej sam. Możesz przyspieszyć, dodać czas albo pominąć osobę, która wypadła z gry.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={onAdvance} className="min-h-11 rounded-xl bg-cyan-300 px-4 text-xs font-black text-slate-950 disabled:opacity-50">
              Dalej →
            </button>
            {flow?.seconds && (
              <button type="button" disabled={busy} onClick={onExtend} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-black text-white disabled:opacity-50">
                +60 s
              </button>
            )}
            {skipButtons}
          </div>
        </div>
      )}
      {!controls && offline.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{skipButtons}</div>}
    </div>
  );
}

function PlayerGame({
  data,
  busy,
  error,
  onAnswer,
  onVote,
  onAdvance,
  onExtend,
  onSkip,
}: {
  data: PlayerResponse;
  busy: boolean;
  error: string;
  onAnswer: (answer: string) => void;
  onVote: (playerId: string, voteType: "suspicion" | "final") => void;
  onAdvance: () => void;
  onExtend: () => void;
  onSkip: (playerId: string) => void;
}) {
  const { room, game } = data;
  const me = game.currentPlayer;
  const [answer, setAnswer] = useState(me?.answer ?? "");

  useEffect(() => {
    setAnswer(me?.answer ?? "");
  }, [game.missionIndex, me?.answer]);

  if (!me) {
    return (
      <Shell room={room} game={game}>
        <div className="mx-auto max-w-xl px-5 py-12 text-center text-zinc-400">Nie udało się odczytać Twojej roli.</div>
      </Shell>
    );
  }

  if (game.phase === "result" && game.result) {
    const won = me.role === "saboteur" ? !game.result.caught : game.result.caught;
    return (
      <Shell room={room} game={game}>
        <section className="mx-auto max-w-2xl px-5 py-12 text-center">
          <span className="text-6xl">{won ? "🏆" : "🎭"}</span>
          <p className="mt-5 text-[10px] font-black uppercase tracking-[.26em] text-cyan-300">KONIEC GRY</p>
          <h1 className="mt-3 text-4xl font-black tracking-[-.055em]">{won ? "WYGRYWASZ" : "TYM RAZEM NIE"}</h1>
          <p className="mt-4 text-base leading-7 text-zinc-400">
            Oszust: <strong className="text-white">{game.result.saboteurName}</strong>. {game.result.caught ? "Grupa ma rację!" : "Przykrywka wytrzymała do końca."}
          </p>

          {game.result.secretOrder && (
            <div className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-5 text-left">
              <p className="text-[9px] font-black uppercase tracking-[.22em] text-amber-300">TAJNY ROZKAZ OSZUSTA</p>
              <p className="mt-2 text-sm font-bold leading-6 text-zinc-200">{game.result.secretOrder}</p>
            </div>
          )}

          <WyslijWynik
            game="pod-przykrywka"
            gameTitle="Pod Przykrywką"
            label="Nasz Oszust"
            score={game.result.caught ? "ZŁAPANY" : "WYGRAŁ"}
            headline={game.result.caught ? "Grupa go rozpracowała." : "Utrzymał przykrywkę do końca."}
            text={
              me.role === "saboteur"
                ? game.result.caught
                  ? "Złapali mnie w Pod Przykrywką. A Wy złapiecie swojego Oszusta?"
                  : "Nikt mnie nie złapał w Pod Przykrywką. A jak będzie u Was?"
                : game.result.caught
                  ? "Złapaliśmy Oszusta w Pod Przykrywką. A Wy dacie radę?"
                  : "Oszust ograł nas w Pod Przykrywką. A Wy go złapiecie?"
            }
            path="/gry/pod-przykrywka"
            background="#ff9db0"
            challenge="A Wy go złapiecie?"
          />

          <a href="/gry/pod-przykrywka" style={{ color: "#fff", fontWeight: 900 }} className="mt-3 block rounded-xl border border-white/25 bg-white/10 px-5 py-4 text-sm">
            Zagrajcie jeszcze raz
          </a>

          <div className="mt-4"><RoleCard role={me.role} /></div>
        </section>
      </Shell>
    );
  }

  return (
    <Shell room={room} game={game}>
      <section className="mx-auto max-w-3xl px-5 py-8">
        {data.playMode === "auto" && (
          <GrasPanel
            game={game}
            controls={Boolean(data.controls)}
            busy={busy}
            onAdvance={onAdvance}
            onExtend={onExtend}
            onSkip={onSkip}
          />
        )}
        {game.phase === "briefing" && <RoleCard role={me.role} />}

        {game.phase === "checkpoint" && (
          <div className="rounded-[2rem] border border-amber-300/20 bg-amber-300/[.055] p-7 text-center">
            <span className="text-5xl">🚨</span>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[.25em] text-amber-300">PUNKT KONTROLNY</p>
            <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">System wybrał osobę do przesłuchania.</h1>
            <div className="mx-auto mt-6 flex max-w-sm items-center gap-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-left">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-2xl">
                {avatar(game.twist.interrogationPlayerAvatar ?? "")}
              </span>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[.18em] text-zinc-500">NA CELOWNIKU</p>
                <strong className="text-lg font-black">{game.twist.interrogationPlayerName ?? "Gracz"}</strong>
              </div>
            </div>
            {game.twist.isCurrentPlayerTarget && (
              <p className="mt-5 rounded-xl border border-red-300/20 bg-red-300/10 px-4 py-3 text-sm font-black text-red-200">
                To Ty. Za chwilę odpowiesz na pytanie przed całą grupą.
              </p>
            )}
          </div>
        )}

        {game.phase === "interrogation" && (
          <div className="rounded-[2rem] border border-red-300/20 bg-red-300/[.045] p-7 text-center">
            <p className="text-[10px] font-black uppercase tracking-[.25em] text-red-300">PRZESŁUCHANIE</p>
            <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">
              {game.twist.isCurrentPlayerTarget ? "Odpowiadasz." : `${game.twist.interrogationPlayerName ?? "Gracz"} odpowiada.`}
            </h1>
            <div className="mt-5"><PhaseTimer startedAt={game.phaseStartedAt} seconds={45} bonusSeconds={game.phaseTimeBonusSeconds} /></div>
            <p className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-5 text-left text-lg font-black leading-8">
              {game.twist.interrogationQuestion ?? "Wyjaśnij swoje dotychczasowe decyzje."}
            </p>
            <p className="mt-4 text-sm leading-6 text-zinc-400">
              {game.twist.isCurrentPlayerTarget
                ? "Odpowiadaj konkretnie. To, co powiesz, może zmienić finałowe głosy."
                : "Nie przerywaj. Słuchaj odpowiedzi i zapamiętaj niespójności."}
            </p>
          </div>
        )}

        {game.phase === "last_word" && (
          <div className="rounded-[2rem] border border-violet-300/20 bg-violet-300/[.045] p-7 text-center">
            <span className="text-5xl">🎙️</span>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[.25em] text-violet-300">OSTATNIE SŁOWO</p>
            <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">
              {game.twist.isCurrentPlayerTarget ? "Masz 30 sekund." : `${game.twist.interrogationPlayerName ?? "Gracz"} ma 30 sekund.`}
            </h1>
            <div className="mt-5"><PhaseTimer startedAt={game.phaseStartedAt} seconds={30} bonusSeconds={game.phaseTimeBonusSeconds} /></div>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-zinc-400">
              {game.twist.isCurrentPlayerTarget
                ? "To Twoja chwila na obronę. Możesz wskazać trop, wyjaśnić swoje decyzje albo rzucić podejrzenie na kogoś innego."
                : "Nie przerywaj. Po tym przemówieniu gra przejdzie do misji 4."}
            </p>
          </div>
        )}

        {game.phase === "spotlight" && (
          <div className="rounded-[2rem] border border-orange-300/20 bg-orange-300/[.05] p-7 text-center">
            <span className="text-5xl">🔥</span>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[.25em] text-orange-300">GORĄCE KRZESŁO</p>
            <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">
              {game.twist.isCurrentPlayerSpotlight
                ? "To Ty trafiasz na gorące krzesło."
                : `${game.twist.spotlightPlayerName ?? "Gracz"} odpowiada solo.`}
            </h1>
            <div className="mt-5"><PhaseTimer startedAt={game.phaseStartedAt} seconds={30} bonusSeconds={game.phaseTimeBonusSeconds} /></div>
            <p className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-5 text-left text-lg font-black leading-8">
              {game.twist.spotlightQuestion ?? "Powiedz, co w tej rundzie wzbudziło Twoje największe podejrzenia."}
            </p>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-zinc-400">
              {game.twist.isCurrentPlayerSpotlight
                ? "Mów konkretnie. Pozostali nie mogą Ci przerywać."
                : "Nie przerywaj. Po tej odpowiedzi od razu rozpocznie się głosowanie."}
            </p>
          </div>
        )}

        {game.phase === "final_defense_intro" && (
          <div className="rounded-[2rem] border border-amber-300/20 bg-amber-300/[.05] p-7 text-center">
            <span className="text-5xl">⚖️</span>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[.25em] text-amber-300">PRZED FINAŁEM</p>
            <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">2 osoby mają prawo do obrony.</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400">
              Zostały wybrane na podstawie łącznej liczby podejrzeń z 5 misji. Po obu wypowiedziach zagłosujesz na dowolnego gracza.
            </p>
            <div className="mt-6 grid gap-3">
              <FinalDefenderCard
                name={game.twist.finalDefenderOneName}
                avatarId={game.twist.finalDefenderOneAvatar}
                votes={Number(game.cumulativeSuspicion.find((item) => votePlayerId(item) === game.twist.finalDefenderOneId)?.votes ?? 0)}
                label="1. NA CELOWNIKU"
              />
              <FinalDefenderCard
                name={game.twist.finalDefenderTwoName}
                avatarId={game.twist.finalDefenderTwoAvatar}
                votes={Number(game.cumulativeSuspicion.find((item) => votePlayerId(item) === game.twist.finalDefenderTwoId)?.votes ?? 0)}
                label="2. NA CELOWNIKU"
              />
            </div>
          </div>
        )}

        {(game.phase === "final_defense_one" || game.phase === "final_defense_two") && (
          <div className="rounded-[2rem] border border-fuchsia-300/20 bg-fuchsia-300/[.045] p-7 text-center">
            <p className="text-[10px] font-black uppercase tracking-[.25em] text-fuchsia-300">
              {game.phase === "final_defense_one" ? "OBRONA 1/2" : "OBRONA 2/2"}
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">
              {game.twist.isCurrentPlayerFinalDefender
                ? "To Twoje 30 sekund."
                : `${game.phase === "final_defense_one"
                    ? game.twist.finalDefenderOneName ?? "Gracz"
                    : game.twist.finalDefenderTwoName ?? "Gracz"} się broni.`}
            </h1>
            <div className="mt-5"><PhaseTimer startedAt={game.phaseStartedAt} seconds={30} bonusSeconds={game.phaseTimeBonusSeconds} /></div>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-zinc-400">
              {game.twist.isCurrentPlayerFinalDefender
                ? "Wyjaśnij swoje podejrzane decyzje, wskaż najmocniejszy trop przeciw komuś innemu i przekonaj grupę, żeby nie głosowała na Ciebie."
                : "Nie przerywaj. Słuchaj argumentów i nie oddawaj jeszcze finałowego głosu."}
            </p>
          </div>
        )}

        {game.phase === "final_locked" && (
          <div className="rounded-[2rem] border border-cyan-300/20 bg-cyan-300/[.045] p-8 text-center">
            <span className="text-6xl">🔒</span>
            <p className="mt-5 text-[10px] font-black uppercase tracking-[.26em] text-cyan-300">GŁOSOWANIE ZAKOŃCZONE</p>
            <h1 className="mt-3 text-4xl font-black tracking-[-.055em]">Twój głos jest ostateczny.</h1>
            <p className="mt-4 text-sm leading-6 text-zinc-400">Odłóż telefon i patrz na wspólny ekran. Za chwilę pojawi się werdykt grupy.</p>
          </div>
        )}

        {game.phase === "final_accused" && (
          <div className="rounded-[2rem] border border-amber-300/20 bg-amber-300/[.05] p-8 text-center">
            <span className="text-5xl">{game.twist.finalTie ? "⚖️" : "🎯"}</span>
            <p className="mt-4 text-[10px] font-black uppercase tracking-[.25em] text-amber-300">WERDYKT GRUPY</p>
            {game.twist.finalTie ? (
              <>
                <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">Remis na pierwszym miejscu.</h1>
                <p className="mt-4 text-sm leading-6 text-zinc-400">Grupa nie wskazała jednej osoby. Jeszcze nie wiadomo, kto naprawdę był Oszustem.</p>
              </>
            ) : (
              <>
                <div className="mx-auto mt-6 grid h-20 w-20 place-items-center rounded-2xl border border-white/10 bg-black/25 text-4xl">
                  {avatar(game.twist.finalAccusedPlayerAvatar ?? "")}
                </div>
                <h1 className="mt-4 text-4xl font-black tracking-[-.055em]">{game.twist.finalAccusedPlayerName ?? "Gracz"}</h1>
                <p className="mt-3 text-sm leading-6 text-zinc-400">To tę osobę wskazała grupa. Rola nadal pozostaje tajna.</p>
              </>
            )}
            <p className="mt-6 rounded-xl border border-white/8 bg-black/20 px-4 py-3 text-xs font-black text-zinc-500">Patrz na wspólny ekran.</p>
          </div>
        )}

        {game.phase !== "briefing" &&
          game.phase !== "checkpoint" &&
          game.phase !== "interrogation" &&
          game.phase !== "last_word" &&
          game.phase !== "spotlight" &&
          game.phase !== "final_defense_intro" &&
          game.phase !== "final_defense_one" &&
          game.phase !== "final_defense_two" &&
          game.phase !== "final_locked" &&
          game.phase !== "final_accused" &&
          game.mission && (
          <div className="flex flex-col gap-5">
            <section className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[9px] font-black uppercase tracking-[.22em] text-cyan-300">{game.mission.category}</span>
                <span className={`rounded-full px-3 py-1 text-[9px] font-black ${me.role === "saboteur" ? "bg-amber-300/10 text-amber-300" : "bg-cyan-300/10 text-cyan-300"}`}>
                  {me.role === "saboteur" ? "OSZUST" : "AGENT"}
                </span>
              </div>
              <h1 className="mt-3 text-3xl font-black tracking-[-.05em]">{game.mission.title}</h1>
              <PlayerMissionPrompt prompt={game.mission.prompt} role={me.role} />
              <SpecialRoundBanner modifier={game.mission.modifier} />

              {me.role === "saboteur" && game.twist.secretOrder && (
                <div className="mt-4 rounded-2xl border border-amber-300/25 bg-amber-300/[.08] p-5">
                  <p className="text-[9px] font-black uppercase tracking-[.22em] text-amber-300">TAJNY ROZKAZ</p>
                  <p className="mt-2 text-sm font-black leading-6 text-amber-50">{game.twist.secretOrder}</p>
                  <p className="mt-3 text-xs leading-5 text-amber-200/60">Nikt poza Tobą tego nie widzi.</p>
                </div>
              )}
            </section>

            {game.phase === "mission" && (
              <form
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  onAnswer(answer);
                }}
                className="rounded-[1.75rem] border border-white/10 bg-white/[.025] p-6"
              >
                <label htmlFor="pp-answer" className="text-[9px] font-black uppercase tracking-[.2em] text-zinc-500">
                  {game.mission.responseMode === "choice" ? "TWÓJ WYBÓR" : "TWOJA ODPOWIEDŹ"}
                </label>

                {game.mission.responseMode === "choice" ? (
                  <div className="mt-3 grid gap-3">
                    {game.mission.options.map((option) => {
                      const selected = answer === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setAnswer(option)}
                          className={`flex min-h-16 items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-black transition active:scale-[.99] ${
                            selected
                              ? "border-cyan-300/55 bg-cyan-300/10 text-white"
                              : "border-white/9 bg-black/20 text-zinc-300"
                          }`}
                        >
                          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${
                            selected ? "border-cyan-300 bg-cyan-300 text-slate-950" : "border-white/15 text-zinc-600"
                          }`}>
                            {selected ? "✓" : ""}
                          </span>
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <textarea
                      id="pp-answer"
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value.slice(0, 120))}
                      maxLength={120}
                      rows={4}
                      placeholder={game.mission.placeholder}
                      className="mt-3 w-full resize-none rounded-2xl border border-white/10 bg-black/25 px-4 py-4 text-base font-bold text-white outline-none placeholder:text-zinc-700 focus:border-cyan-300/45"
                    />
                    <div className="mt-2 flex items-center justify-between text-xs text-zinc-600">
                      <span>{me.answer ? "Możesz zmienić odpowiedź, dopóki prowadzący jej nie odkryje." : "Krótko i konkretnie."}</span>
                      <span>{answer.length}/120</span>
                    </div>
                  </>
                )}

                {game.mission.responseMode === "choice" && (
                  <p className="mt-3 text-xs leading-5 text-zinc-600">
                    Wybierz jedną odpowiedź. Możesz ją zmienić, dopóki prowadzący nie pokaże wyników.
                  </p>
                )}

                <button type="submit" disabled={busy || !answer.trim()} className="mt-5 w-full rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-500 px-5 py-4 text-sm font-black text-slate-950 disabled:opacity-35">
                  {busy
                    ? "ZAPISUJĘ…"
                    : me.answer
                      ? "ZAPISZ ZMIANĘ"
                      : game.mission.responseMode === "choice"
                        ? "ZATWIERDŹ WYBÓR"
                        : "ZATWIERDŹ ODPOWIEDŹ"}
                </button>
                {me.answer && <p className="mt-3 text-center text-xs font-black text-emerald-300">✓ Odpowiedź zapisana</p>}
              </form>
            )}

            {game.phase === "evidence" && (
              <div className={`${data.playMode === "auto" ? "order-first " : ""}rounded-[1.75rem] border border-cyan-300/15 bg-cyan-300/[.05] p-6 text-center`}>
                <span className="text-4xl">{game.mission.modifier === "anonymous" ? "🕶️" : "💬"}</span>
                <h2 className="mt-3 text-2xl font-black">
                  {game.mission.modifier === "anonymous"
                    ? "Nie wiesz, czyja jest która odpowiedź"
                    : data.playMode === "auto"
                      ? "Porównajcie odpowiedzi"
                      : "Patrz na wspólny ekran"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {game.mission.modifier === "anonymous"
                    ? "Najpierw oceniajcie tylko treść. Autorzy zostaną ujawnieni dopiero w chwili rozpoczęcia głosowania."
                    : data.playMode === "auto"
                      ? game.mission.modifier === "hot_seat"
                        ? "Broń swojej odpowiedzi i pytaj innych. Za chwilę jedna osoba trafi na gorące krzesło."
                        : "Broń swojej odpowiedzi i pytaj innych. Kto odpowiada zbyt ogólnie?"
                      : game.mission.modifier === "hot_seat"
                      ? "Prowadzący pokazuje odpowiedzi i prowadzi dyskusję. Za chwilę jedna osoba trafi na gorące krzesło."
                      : "Prowadzący pokazuje wszystkie odpowiedzi. Broń swojej i zadawaj pytania innym."}
                </p>
                {data.playMode === "auto" && (
                  <div className="mt-5 text-left">
                    <AnswerCards game={game} />
                  </div>
                )}
              </div>
            )}

            {game.phase === "suspicion" && (
              <div className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6">
                <span className="text-3xl">{game.mission.modifier === "silent" ? "🤫" : "🗳️"}</span>
                <h2 className="mt-3 text-2xl font-black">
                  {game.mission.modifier === "silent" ? "Cicha runda" : "Kto jest najbardziej podejrzany?"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {game.mission.modifier === "silent"
                    ? "Bez rozmowy. Przeczytaj odpowiedzi i oddaj głos."
                    : game.mission.modifier === "anonymous"
                      ? "Autorzy zostali ujawnieni. Nie ma już dodatkowej dyskusji, teraz liczy się Twój głos."
                      : "Nie możesz wskazać siebie. Możesz zmienić głos, dopóki prowadzący nie pokaże wyniku."}
                </p>

                {(game.mission.modifier === "silent" || game.mission.modifier === "anonymous") && (
                  <div className="mt-5">
                    <p className="mb-3 text-[9px] font-black uppercase tracking-[.18em] text-zinc-500">ODPOWIEDZI I AUTORZY</p>
                    <AnswerCards game={game} />
                  </div>
                )}

                <div className="mt-5"><VotePicker game={game} busy={busy} voteType="suspicion" onVote={onVote} /></div>
                {me.voteTargetId && <p className="mt-4 text-center text-xs font-black text-emerald-300">✓ Głos zapisany</p>}
              </div>
            )}

            {game.phase === "suspicion_result" && (
              <div className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6">
                <span className="text-3xl">🔎</span>
                <h2 className="mt-3 text-2xl font-black">Poziom podejrzeń</h2>
                <div className="mt-5">
                  <SuspicionSpotlight data={game.suspicion} />
                  <SuspicionBars data={game.suspicion} />
                </div>
                {game.missionIndex > 1 && (
                  <div className="mt-6 border-t border-white/8 pt-5">
                    <p className="mb-3 text-[9px] font-black uppercase tracking-[.18em] text-cyan-300">ŁĄCZNIE W CAŁEJ GRZE</p>
                    <SuspicionBars data={game.cumulativeSuspicion} />
                  </div>
                )}
              </div>
            )}

            {game.phase === "final_vote" && (
              <div className="rounded-[1.75rem] border border-amber-300/20 bg-amber-300/[.05] p-6">
                <span className="text-4xl">🎯</span>
                <h2 className="mt-3 text-3xl font-black">Ostatnie wskazanie</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">To ten głos rozstrzygnie grę. Remis na pierwszym miejscu pomaga Oszustowi.</p>
                <div className="mt-5"><VotePicker game={game} busy={busy} voteType="final" onVote={onVote} /></div>
                {me.voteTargetId && <p className="mt-4 text-center text-xs font-black text-emerald-300">✓ Finałowy głos zapisany</p>}
              </div>
            )}
          </div>
        )}

        {error && <div className="mt-5 rounded-2xl border border-red-400/25 bg-red-400/10 p-4 text-sm font-bold text-red-200">{error}</div>}
      </section>
    </Shell>
  );
}

export default function GameClient({ code }: { code: string }) {
  const [data, setData] = useState<ResponseState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/gra/pod-przykrywka/${code}`, { cache: "no-store" });
      const payload = await response.json();
      if (response.status === 401) {
        window.location.assign(`/pokoj/${code}`);
        return;
      }
      if (!response.ok) {
        setError(payload.error ?? "Nie udało się pobrać stanu gry.");
        return;
      }
      setData(payload as ResponseState);
      announceGameState("pod-przykrywka", payload);
    } catch {
      setError("Nie udało się połączyć z grą.");
    }
  }, [code]);

  usePoll(load, 2000);

  const phaseRef = useRef("");
  const autoRef = useRef(false);
  useEffect(() => {
    phaseRef.current = data?.game.phase ?? "";
    autoRef.current = data?.role === "player" && data.playMode === "auto";
  }, [data]);

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/gra/pod-przykrywka/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Coś poszło nie tak.");
        return false;
      }
      await load();
      return true;
    } catch {
      setError("Nie udało się połączyć z grą.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const handlers = useMemo(() => ({
    // Z nazwą etapu: przycisk i licznik naraz nie przeskoczą dwóch etapów.
    advance: () =>
      void send(autoRef.current ? { action: "advance", expectedPhase: phaseRef.current } : { action: "advance" }),
    extend: () => void send({ action: "extend_timer", seconds: 60 }),
    skip: (playerId: string) => void send({ action: "skip_player", playerId, expectedPhase: phaseRef.current }),
    answer: (answer: string) => void send({ action: "answer", answer }),
    vote: (targetPlayerId: string, voteType: "suspicion" | "final") =>
      void send({ action: "vote", targetPlayerId, voteType }),
  // send intentionally uses current closure state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [code]);

  // Tryb bez prowadzącego: telefon twórcy pokoju przełącza fazy za Grasia
  // (po czasie fazy albo gdy wszyscy odpowiedzą/zagłosują). Raz na fazę.
  const standInDelay = useStandInDelay();
  const autoLeader = Boolean(data && data.role === "player" && data.controls);
  const autoKey = data && data.role === "player" && data.playMode === "auto"
    ? `${data.game.missionIndex}:${data.game.phase}:${data.game.phaseStartedAt}`
    : null;
  const autoAt = autoKey && data?.game ? autoAdvanceAt(data.game) : null;
  // Gdy etap czeka na wszystkich, autoAt rośnie z każdym odświeżeniem. Zastępca musi
  // liczyć od chwili, gdy komplet jest gotowy, inaczej jego licznik nigdy nie dobiegnie końca.
  const autoBucket = !autoAt
    ? null
    : !autoLeader && data && AUTO_FLOW[data.game.phase]?.waitAll
      ? "komplet"
      : Math.round(autoAt / 5000);
  useEffect(() => {
    if (!autoKey || !autoAt) return;
    const wait = Math.max(0, autoAt - Date.now());
    if (!autoLeader) {
      // Telefon twórcy pokoju milczy: po chwili zastępuje go inny telefon.
      const expectedPhase = data?.game.phase ?? "";
      const step = () =>
        void fetch(`/api/gra/pod-przykrywka/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "advance", expectedPhase }),
        }).catch(() => undefined);
      let repeat: number | undefined;
      const first = window.setTimeout(() => {
        step();
        repeat = window.setInterval(step, standInDelay);
      }, wait + standInDelay);
      return () => {
        window.clearTimeout(first);
        window.clearInterval(repeat);
      };
    }
    const expectedPhase = data?.game.phase ?? "";
    const timer = window.setTimeout(() => void send({ action: "advance", expectedPhase }), wait);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoKey, autoBucket, autoLeader]);

  if (!data) {
    return (
      <main className="min-h-screen bg-[#041019] px-5 py-16 text-center text-white">
        <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/[.03] p-8">
          <span className="text-4xl">🕵️</span>
          <h1 className="mt-4 text-2xl font-black">Łączenie z misją…</h1>
          {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        </div>
      </main>
    );
  }

  return data.role === "host" ? (
    <HostGame
      data={data}
      busy={busy}
      error={error}
      onAdvance={handlers.advance}
      onExtend={handlers.extend}
      onSkip={handlers.skip}
    />
  ) : (
    <PlayerGame
      data={data}
      busy={busy}
      error={error}
      onAnswer={handlers.answer}
      onVote={handlers.vote}
      onAdvance={handlers.advance}
      onExtend={handlers.extend}
      onSkip={handlers.skip}
    />
  );
}
