"use client";

import { announceGameState } from "@/lib/game-state-event";
import { usePoll } from "@/lib/use-poll";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { GrasSays, type GrasMood } from "@/components/gras";
import AktaNocyCoverArtwork from "@/components/akta-nocy-cover-artwork";
import {
  AktaNocyEvidenceArtwork,
  AktaNocyStageArtwork,
} from "@/components/akta-nocy-artwork";
import {
  AktaAmbience,
  AktaAudio,
  AktaSheet,
  CaseBriefing,
  CaseToolbar,
  CastList,
  CulpritCurtain,
  ExitGameLink,
  GroupVerdict,
  InterrogationBoard,
  useDraft,
  useScrollTopOnChange,
} from "@/components/akta-nocy-shared";
import { useStandInDelay } from "@/lib/auto-step";
import { AKTA_NOCY_AUDIO, AKTA_NOCY_EVIDENCE_AUDIO } from "@/lib/akta-nocy-audio";
import { APARTAMENT_214_BRIEFING } from "@/lib/akta-nocy-briefing";

const AUDIO = AKTA_NOCY_AUDIO["apartament-214"];

type HostProgress = {
  player_id: string;
  display_name: string;
  avatar: string;
  dossier_opened: boolean;
};

type Evidence = {
  id: string;
  no: string;
  title: string;
  source: string;
  time?: string;
  summary: string;
  details: string[];
  question: string;
  image?: string;
};

type HostInterrogation = {
  playerId: string;
  displayName: string;
  avatar: string;
  characterName: string;
  characterLabel: string;
  headline: string;
  prompts: string[];
  pressurePoint: string;
};

type PublicCastMember = {
  playerId: string;
  displayName: string;
  avatar: string;
  characterName: string;
  characterLabel: string;
};

type ReconstructionEvent = {
  key: string;
  title: string;
  copy: string;
};

type ReconstructionOption = {
  key: string;
  label: string;
};

type ReconstructionSummary = {
  total: number;
  submitted: number;
  suspectRanking: Array<PublicCastMember & { count: number }>;
  motiveRanking: Array<ReconstructionOption & { count: number }>;
  coverupRanking: Array<ReconstructionOption & { count: number }>;
  consensusTimeline: Array<{
    key: string;
    title: string;
    count: number;
    avgPosition: number;
  }>;
};

type ReconstructionHostState = {
  players: Array<{
    playerId: string;
    displayName: string;
    avatar: string;
    submitted: boolean;
  }>;
  summary: ReconstructionSummary | null;
};

type ReconstructionPlayerState = {
  submitted: boolean;
  event_order: string[];
  suspect_player_id: string;
  motive_key: string;
  coverup_key: string;
} | null;

type AccusationSummary = {
  total: number;
  correctSuspect: number;
  correctMotive: number;
  correctEvidence: number;
  fullyCorrect: number;
  verdict: { detectives: number; correct: number; groupWins: boolean };
  results: Array<{
    playerId: string;
    displayName: string;
    avatar: string;
    isCulprit: boolean;
    suspect: PublicCastMember | null;
    motiveKey: string;
    motiveLabel: string;
    evidenceId: string;
    evidenceNo: string;
    evidenceTitle: string;
    suspectCorrect: boolean;
    motiveCorrect: boolean;
    evidenceCorrect: boolean;
    fullyCorrect: boolean;
  }>;
};

type AccusationHostState = {
  players: Array<{
    playerId: string;
    displayName: string;
    avatar: string;
    submitted: boolean;
  }>;
  summary: AccusationSummary | null;
};

type AccusationPlayerState = {
  submitted: boolean;
  suspect_player_id: string;
  motive_key: string;
  evidence_id: string;
} | null;

type RevealPayload = {
  step: number;
  culprit: PublicCastMember | null;
  content: {
    eyebrow: string;
    title: string;
    subtitle?: string;
    body: string;
    bullets?: readonly string[];
    whyItFits?: readonly string[];
    timeline?: ReadonlyArray<{ time: string; text: string }>;
    redHerrings?: ReadonlyArray<{ name: string; truth: string }>;
  };
} | null;

type AccusationVerdict = {
  suspect: PublicCastMember | null;
  motiveLabel: string;
  evidenceNo: string;
  evidenceTitle: string;
  suspectCorrect: boolean;
  motiveCorrect: boolean;
  evidenceCorrect: boolean;
} | null;

type RoleCard = {
  id: string;
  name: string;
  shortLabel: string;
  publicBio: string;
  privateSecret: string;
  objective: string;
  openingStatement: string;
  privateKnowledge: string[];
  timeline: string[];
  core: boolean;
  isCulprit: boolean;
  culpritBriefing?: string;
  dossierOpened: boolean;
};

type HostState = {
  role: "host";
  room: {
    code: string;
    status: string;
    phase: string | null;
  };
  progress: HostProgress[];
  evidence: Evidence[];
  interrogations: HostInterrogation[];
  cast: PublicCastMember[];
  reconstruction: ReconstructionHostState | null;
  reconstructionEvents: ReconstructionEvent[];
  motiveOptions: ReconstructionOption[];
  coverupOptions: ReconstructionOption[];
  accusation: AccusationHostState | null;
  reveal: RevealPayload;
};

type AutoInterrogation = {
  playerId: string;
  displayName: string;
  characterName: string;
  headline: string;
  prompts: string[];
  pressurePoint: string;
};

type PlayerState = {
  role: "player";
  /** Apartament 214 bez prowadzącego: Graś prowadzi, twórca pokoju ma sterowanie. */
  playMode?: "host" | "auto";
  controls?: boolean;
  groupVerdict?: { detectives: number; correct: number; groupWins: boolean } | null;
  autoInterrogations?: AutoInterrogation[];
  room: {
    code: string;
    status: string;
    phase: string | null;
  };
  player: {
    id: string;
    displayName: string;
    avatar: string;
  };
  roleCard: RoleCard;
  evidence: Evidence[];
  cast: PublicCastMember[];
  reconstruction: ReconstructionPlayerState;
  reconstructionEvents: ReconstructionEvent[];
  motiveOptions: ReconstructionOption[];
  coverupOptions: ReconstructionOption[];
  accusation: AccusationPlayerState;
  accusationVerdict: AccusationVerdict;
  reveal: RevealPayload;
};

type ClosedState = {
  role: "closed";
  room: {
    code: string;
    status: string;
    phase: string | null;
  };
};

type GameState = HostState | PlayerState | ClosedState;

function AktaNocyAvatar({
  seed,
  size = 36,
}: {
  seed: string;
  size?: number;
}) {
  const variant = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;

  const mark = (() => {
    switch (variant) {
      case 0:
        return (
          <>
            <path d="M50 20c-17 0-29 13-29 30 0 8 3 15 8 21" />
            <path d="M50 29c-12 0-21 9-21 21 0 9 5 16 12 21" />
            <path d="M50 38c-7 0-12 5-12 12 0 8 5 13 12 18" />
            <path d="M50 20c17 0 29 13 29 30 0 13-7 24-18 30" />
            <path d="M50 29c12 0 21 9 21 21 0 10-6 19-15 23" />
            <path d="M50 38c7 0 12 5 12 12 0 6-3 11-8 15" />
          </>
        );
      case 1:
        return (
          <>
            <rect x="19" y="24" width="62" height="52" rx="8" />
            <path d="M28 38h24M28 48h15" />
            <text x="62" y="62" textAnchor="middle" fontSize="18" fontWeight="900" fill="currentColor" stroke="none">
              214
            </text>
          </>
        );
      case 2:
        return (
          <>
            <path d="M22 39h43l13 9v17H35L22 56Z" />
            <circle cx="43" cy="52" r="8" />
            <path d="M28 65 18 78M56 65l10 13" />
          </>
        );
      case 3:
        return (
          <>
            <path d="M20 31h24l8 8h28v35H20Z" />
            <path d="M28 49h43M28 58h35M28 67h26" />
          </>
        );
      case 4:
        return (
          <>
            <circle cx="38" cy="45" r="14" />
            <circle cx="38" cy="45" r="5" />
            <path d="M50 55 77 79M64 67l7-7M70 73l7-7" />
          </>
        );
      default:
        return (
          <>
            <rect x="21" y="23" width="58" height="54" rx="9" />
            <path d="M29 54h7l4-15 7 27 7-34 7 28 5-13 5 7h6" />
            <circle cx="69" cy="35" r="3" fill="currentColor" stroke="none" />
          </>
        );
    }
  })();

  return (
    <span
      className="inline-grid shrink-0 place-items-center overflow-hidden rounded-xl border border-amber-200/15 bg-[radial-gradient(circle_at_35%_30%,rgba(141,83,46,.28),rgba(14,8,7,.96)_68%)] text-amber-200 shadow-[inset_0_0_18px_rgba(0,0,0,.45),0_5px_18px_rgba(0,0,0,.28)]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        className="h-[76%] w-[76%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {mark}
      </svg>
    </span>
  );
}

function avatar(id: string, identity = "", size = 36) {
  return <AktaNocyAvatar seed={`${id}:${identity}`} size={size} />;
}

function isEvidenceAPhase(phase: string | null) {
  return Boolean(phase?.startsWith("dowody_a_"));
}

function isEvidenceBPhase(phase: string | null) {
  return Boolean(phase?.startsWith("dowody_b_"));
}

function isEvidencePhase(phase: string | null) {
  return isEvidenceAPhase(phase) || isEvidenceBPhase(phase);
}


// ---- Apartament 214 bez prowadzącego: plan Grasia -------------------------------
// seconds: czas etapu, po którym Graś idzie dalej; gate: etap czeka na wszystkich
// (telefon twórcy pokoju co kilka sekund próbuje przejść dalej, a baza pilnuje kompletu).
type AutoStep = { seconds?: number; gate?: boolean; action: "advance" | "revealEvidenceA" | "revealEvidenceB" | null };

function aktaAutoStep(phase: string, players: number): AutoStep {
  if (phase === "akta_osobowe") return { gate: true, action: "advance" };
  if (phase === "pierwsze_zeznania") return { seconds: Math.max(180, players * 45), action: "advance" };
  if (/^dowody_a_[123]$/.test(phase)) return { seconds: 100, action: "revealEvidenceA" };
  if (phase === "dowody_a_4") return { seconds: 100, action: "advance" };
  if (phase === "przesluchania_a") return { seconds: Math.max(300, players * 75), action: "advance" };
  if (/^dowody_b_[1234]$/.test(phase)) return { seconds: 100, action: "revealEvidenceB" };
  if (phase === "dowody_b_5") return { seconds: 100, action: "advance" };
  if (phase === "rekonstrukcja" || phase === "akt_oskarzenia") return { gate: true, action: "advance" };
  if (phase === "rekonstrukcja_wynik") return { seconds: 60, action: "advance" };
  if (/^ujawnienie_[123]$/.test(phase)) return { seconds: 35, action: "advance" };
  return { action: null };
}

function aktaGrasLine(phase: string): { title: string; text: string; mood: GrasMood } {
  if (phase === "akta_osobowe")
    return { title: "Otwórzcie swoje akta.", text: "Czytajcie w tajemnicy. Ruszamy, gdy wszyscy je otworzą.", mood: "idle" };
  if (phase === "pierwsze_zeznania")
    return { title: "Pierwsze zeznania!", text: "Po kolei: przedstaw swoją postać i powiedz, gdzie była tej nocy. Ok. 30–45 s na osobę.", mood: "happy" };
  if (phase.startsWith("dowody_a_"))
    return { title: "Nowy dowód z paczki A.", text: "Przeczytajcie go na telefonach i porozmawiajcie: kogo obciąża, kogo oczyszcza?", mood: "tense" };
  if (phase === "przesluchania_a")
    return { title: "Przesłuchania!", text: "Po kolei czytajcie na głos pytania do każdej postaci. Przesłuchiwany odpowiada zgodnie z aktami, może blefować.", mood: "tense" };
  if (phase.startsWith("dowody_b_"))
    return { title: "Paczka dowodowa B.", text: "Nowe tropy zmieniają obraz nocy. Sprawdźcie, co nie pasuje do zeznań.", mood: "tense" };
  if (phase === "rekonstrukcja")
    return { title: "Rekonstrukcja nocy.", text: "Każdy na swoim telefonie układa przebieg zdarzeń. Idziemy dalej, gdy wszyscy wyślą.", mood: "idle" };
  if (phase === "rekonstrukcja_wynik")
    return { title: "Wasze rekonstrukcje.", text: "Opowiedzcie na głos, jaką kolejność ułożyliście i kogo podejrzewacie.", mood: "tense" };
  if (phase === "akt_oskarzenia")
    return { title: "Akt oskarżenia!", text: "Wskaż sprawcę, motyw i dowód. Idziemy dalej, gdy wszyscy oddadzą oskarżenie.", mood: "tense" };
  if (phase.startsWith("ujawnienie_"))
    return { title: "Ujawnienie prawdy…", text: "Patrzcie na telefony. Zaraz wszystko się wyjaśni.", mood: phase === "ujawnienie_4" ? "happy" : "tense" };
  return { title: "Graś czuwa nad śledztwem.", text: "", mood: "idle" };
}

function AktaGrasBar({
  data,
  dueAt,
  busy,
  onNext,
  onClose,
}: {
  data: PlayerState;
  dueAt: number | null;
  busy: boolean;
  onNext: () => void;
  onClose: () => void;
}) {
  const phase = data.room.phase ?? "";
  const line = aktaGrasLine(phase);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = dueAt ? Math.max(0, Math.ceil((dueAt - now) / 1000)) : null;
  const interrogations = phase === "przesluchania_a" ? data.autoInterrogations ?? [] : [];

  return (
    <section className="relative bg-[#070504] px-4 pt-5 text-[#f8eee2] sm:px-6">
      <div className="mx-auto max-w-3xl rounded-[1.6rem] border border-amber-300/15 bg-[#140b08] p-4 sm:p-5">
        <GrasSays
          game="akta-nocy"
          mood={line.mood}
          label="GRAŚ PROWADZI ŚLEDZTWO"
          title={line.title}
          size={80}
          aside={data.controls && left !== null ? <span className="text-xs font-black text-slate-500">Dalej za {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span> : null}
        >
          {line.text}
        </GrasSays>

        {interrogations.length > 0 && (
          <div className="mt-4 grid gap-3">
            {interrogations.map((item) => (
              <article key={item.playerId} className="rounded-2xl border border-orange-200/12 bg-black/25 p-4">
                <p className="text-[11px] font-black uppercase tracking-[.16em] text-amber-300/80">
                  {item.characterName} · gra {item.displayName}
                </p>
                <strong className="mt-1 block text-sm">{item.headline}</strong>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-orange-50/80">
                  {item.prompts.map((prompt) => <li key={prompt}>{prompt}</li>)}
                </ol>
                <p className="mt-2 text-xs text-orange-50/55">Dociśnij: {item.pressurePoint}</p>
              </article>
            ))}
          </div>
        )}

        {data.controls && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3">
            <p className="text-[11px] font-black uppercase tracking-[.16em] text-amber-300/80">STEROWANIE · TWÓRCA POKOJU</p>
            <p className="mt-1 text-xs leading-5 text-orange-50/60">Graś prowadzi sam. Możesz przejść dalej wcześniej, gdy wszyscy są gotowi.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {phase !== "ujawnienie_4" ? (
                <button type="button" disabled={busy} onClick={onNext} className="min-h-11 rounded-xl bg-amber-400 px-4 text-xs font-black text-[#1a0b08] disabled:opacity-50">
                  Dalej →
                </button>
              ) : (
                <button type="button" disabled={busy} onClick={onClose} className="min-h-11 rounded-xl bg-amber-400 px-4 text-xs font-black text-[#1a0b08] disabled:opacity-50">
                  Zamknij sprawę
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function AktaNocyGameClient({ code }: { code: string }) {
  const [data, setData] = useState<GameState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dossierVisible, setDossierVisible] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/gra/akta-nocy/${code}`, {
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Nie udało się odczytać gry.");
        return;
      }

      setData(result as GameState);
      announceGameState("akta-nocy", result);
    } catch {
      setError("Nie udało się połączyć z rozgrywką.");
    }
  }, [code]);

  usePoll(load, 2500);

  useScrollTopOnChange(
    data ? `${data.room.phase}:${dossierVisible ? "akta" : "gra"}` : undefined,
  );

  async function send(
    action: string,
    payload: Record<string, unknown> = {},
  ) {
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/gra/akta-nocy/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, action }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Nie udało się wykonać akcji.");
        return false;
      }

      await load();
      return true;
    } catch {
      setError("Nie udało się połączyć z rozgrywką.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Graś (tryb bez prowadzącego): telefon twórcy pokoju przełącza etapy.
  // Gdy zgaśnie, po chwili robi to telefon innego gracza.
  const standInDelay = useStandInDelay();
  const autoPlayer = data && data.role === "player" && data.playMode === "auto" ? data : null;
  const autoLeader = Boolean(autoPlayer?.controls);
  const autoPhase = autoPlayer?.room.phase ?? null;
  const autoStep = autoPhase ? aktaAutoStep(autoPhase, autoPlayer?.cast.length ?? 5) : null;
  const phaseSeenAt = useRef<{ phase: string | null; at: number }>({ phase: null, at: 0 });
  if (autoPhase && phaseSeenAt.current.phase !== autoPhase) {
    phaseSeenAt.current = { phase: autoPhase, at: Date.now() };
  }
  const autoDueAt = autoStep?.seconds ? phaseSeenAt.current.at + autoStep.seconds * 1000 : null;

  useEffect(() => {
    if (!autoPhase || !autoStep?.action) return;
    const action = autoStep.action;
    if (!autoLeader) {
      const step = () =>
        void fetch(`/api/gra/akta-nocy/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, expectedPhase: autoPhase }),
        }).then((r) => (r.ok ? load() : undefined)).catch(() => undefined);
      let repeat: number | undefined;
      const first = window.setTimeout(() => {
        step();
        repeat = window.setInterval(step, standInDelay);
      }, (autoDueAt ? Math.max(0, autoDueAt - Date.now()) : 0) + standInDelay);
      return () => {
        window.clearTimeout(first);
        window.clearInterval(repeat);
      };
    }
    if (autoStep.gate) {
      const timer = window.setInterval(() => {
        void fetch(`/api/gra/akta-nocy/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Z nazwą etapu: spóźniona powtórka nie przeskoczy następnego etapu.
          body: JSON.stringify({ action, expectedPhase: autoPhase }),
        }).then((r) => (r.ok ? load() : undefined)).catch(() => undefined);
      }, 5000);
      return () => window.clearInterval(timer);
    }
    if (!autoDueAt) return;
    const timer = window.setTimeout(() => void send(action, { expectedPhase: autoPhase }), Math.max(0, autoDueAt - Date.now()));
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPhase, autoDueAt, autoLeader]);

  async function openDossier() {
    const ok = await send("openDossier");
    if (ok) setDossierVisible(true);
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-[#070504] text-[#f8eee2]">
        <div className="mx-auto max-w-5xl px-5 py-20 text-center text-sm text-orange-50/75">
          Otwieramy akta sprawy…
        </div>
      </main>
    );
  }

  if (data.role === "closed") {
    return <ClosedView code={data.room.code} />;
  }

  if (data.role === "host") {
    return (
      <HostView
        data={data}
        busy={busy}
        error={error}
        onAdvance={() => void send("advance")}
        onRevealA={() => void send("revealEvidenceA")}
        onRevealB={() => void send("revealEvidenceB")}
        onClose={() => void send("closeGame")}
      />
    );
  }

  const grasNext = () => {
    const step = aktaAutoStep(data.room.phase ?? "", data.cast.length);
    if (step.action) void send(step.action, { expectedPhase: data.room.phase ?? "" });
  };

  return (
    <>
    {data.playMode === "auto" && (
      <AktaGrasBar
        data={data}
        dueAt={autoDueAt}
        busy={busy}
        onNext={grasNext}
        onClose={() => void send("closeGame")}
      />
    )}
    <PlayerView
      data={data}
      busy={busy}
      error={error}
      dossierVisible={dossierVisible}
      onOpen={() => void openDossier()}
      onHide={() => setDossierVisible(false)}
      onShow={() => setDossierVisible(true)}
      onSubmitReconstruction={(payload) =>
        send("submitReconstruction", payload)
      }
      onSubmitAccusation={(payload) =>
        send("submitAccusation", payload)
      }
    />
    <div className="relative bg-[#070504] px-4 pb-8 pt-2 text-center">
      <ExitGameLink />
    </div>
    </>
  );
}

function ClosedView({ code }: { code: string }) {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="relative mx-auto flex min-h-screen max-w-3xl items-center px-5 py-10">
        <section className="w-full rounded-[2rem] border border-orange-200/12 bg-[#120907]/95 p-7 text-center shadow-[0_30px_100px_rgba(0,0,0,.6)] sm:p-10">
          <span className="text-[11px] font-black uppercase tracking-[.3em] text-red-300">
            SPRAWA <span className="kod-pokoju">{code}</span> · ZAMKNIĘTA
          </span>
          <h1 className="mt-4 font-serif text-5xl font-black tracking-[-.04em]">
            Akta zostały zamknięte.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-orange-50/75">
            Rozgrywka została formalnie zakończona. Wynik i przebieg sprawy nie będą już zmieniane.
          </p>
          <AktaNocyStageArtwork kind="closed" />
          <a
            href="/"
            className="mt-7 inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-red-700 to-orange-600 px-6 py-4 text-sm font-black text-white transition hover:brightness-110"
          >
            WRÓĆ DO zaGRAj
          </a>
        </section>
      </div>
    </main>
  );
}

function HostView({
  data,
  busy,
  error,
  onAdvance,
  onRevealA,
  onRevealB,
  onClose,
}: {
  data: HostState;
  busy: boolean;
  error: string;
  onAdvance: () => void;
  onRevealA: () => void;
  onRevealB: () => void;
  onClose: () => void;
}) {
  const phase = data.room.phase;
  const opened = data.progress.filter((player) => player.dossier_opened).length;
  const allOpened = data.progress.length >= 5 && opened === data.progress.length;

  if (phase === "akta_osobowe") {
    return (
      <HostShell code={data.room.code} label="PANEL PROWADZĄCEGO">
        <section className="grid gap-6 lg:grid-cols-[1.08fr_.92fr]">
          <div className="rounded-[1.8rem] border border-orange-100/10 bg-[#120907]/95 p-6 shadow-2xl sm:p-8">
            <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
              ETAP 00 · AKTA OSOBOWE
            </span>
            <h1 className="mt-3 max-w-3xl font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
              Posłuchajcie, co się stało.
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-orange-50/75">
              Przeczytaj to na głos albo włącz nagranie. Potem każdy czyta swoje akta w tajemnicy.
            </p>

            <CaseBriefing briefing={APARTAMENT_214_BRIEFING} audioSrc={AUDIO.intro} />

            <AktaNocyCoverArtwork className="mt-6" />

            <div className="mt-7">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
                    Otwarte akta
                  </span>
                  <strong className="mt-1 block text-4xl font-black">
                    {opened}/{data.progress.length}
                  </strong>
                </div>
                <span
                  className={`rounded-full border px-3 py-2 text-xs font-black ${
                    allOpened
                      ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
                      : "border-orange-100/10 bg-white/[.03] text-orange-100/68"
                  }`}
                >
                  {allOpened ? "WSZYSCY GOTOWI" : "CZEKAMY"}
                </span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/35">
                <i
                  className="block h-full rounded-full bg-gradient-to-r from-red-700 to-orange-500 transition-all"
                  style={{
                    width: `${
                      data.progress.length
                        ? Math.round((opened / data.progress.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <Roster progress={data.progress} />
        </section>

        {error && <ErrorBox message={error} />}

        <section className="akta-action">
          <div>
            <strong className="block text-lg">Kiedy wszyscy przeczytają akta</strong>
            <span className="mt-1 block text-sm text-orange-50/68">
              Rozpocznij pierwsze zeznania. Gracze będą mogli zatajać sekrety i budować alibi.
            </span>
          </div>
          <PrimaryButton disabled={!allOpened || busy} onClick={onAdvance}>
            {busy ? "CHWILA…" : "ROZPOCZNIJ ZEZNANIA →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (phase === "pierwsze_zeznania") {
    return (
      <HostShell code={data.room.code} label="PIERWSZE ZEZNANIA">
        <section className="rounded-[1.8rem] border border-orange-100/10 bg-[#120907]/95 p-6 shadow-2xl sm:p-8">
          <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
            ETAP 01 · PIERWSZE ZEZNANIA
          </span>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
            Każdy opowiada, gdzie był tej nocy.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-orange-50/75">
            Mówcie po kolei, na głos. Chodzi o czas od 22:30 do 23:05.
          </p>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              "Powiedz, kim jesteś i skąd znasz Marka.",
              "Powiedz, gdzie byłeś lub byłaś i o której godzinie.",
              "Sekret możesz przemilczeć. Inni mogą pytać.",
            ].map((item, index) => (
              <div
                key={item}
                className="rounded-2xl border border-orange-100/8 bg-white/[.025] p-4 text-sm leading-6 text-orange-50/80"
              >
                <b className="mr-2 text-red-300">{index + 1}.</b>
                {item}
              </div>
            ))}
          </div>
          <CastList cast={data.cast} />
        </section>

        {error && <ErrorBox message={error} />}

        <section className="akta-action">
          <div>
            <strong className="block text-lg">Kiedy każdy złoży pierwsze zeznanie</strong>
            <span className="mt-1 block text-sm text-orange-50/68">
              Pokaż pierwszy dowód. Zobaczą go wszyscy, także na telefonach.
            </span>
          </div>
          <PrimaryButton disabled={busy} onClick={onAdvance}>
            {busy ? "OTWIERANIE…" : "OTWÓRZ PACZKĘ DOWODOWĄ A →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (isEvidenceAPhase(phase)) {
    const allEvidence = data.evidence.length >= 4;

    return (
      <HostShell code={data.room.code} label="PACZKA DOWODOWA A">
        <EvidenceStage
          evidence={data.evidence}
          eyebrow="ETAP 02 · PACZKA DOWODOWA A"
          title="Przeczytaj na głos. Czy ktoś mówił coś innego?"
        />

        {error && <ErrorBox message={error} />}

        <section className="akta-action">
          <div>
            <strong className="block text-lg">
              {allEvidence ? "Paczka A jest kompletna" : `Ujawnione dowody: ${data.evidence.length} z 4`}
            </strong>
            <span className="mt-1 block text-sm text-orange-50/68">
              {allEvidence
                ? "Teraz dostaniesz gotowe pytania do każdej postaci."
                : "Daj ekipie chwilę na dyskusję przed pokazaniem kolejnego dokumentu."}
            </span>
          </div>
          <PrimaryButton
            disabled={busy}
            onClick={allEvidence ? onAdvance : onRevealA}
          >
            {busy
              ? "CHWILA…"
              : allEvidence
                ? "ROZPOCZNIJ PRZESŁUCHANIA →"
                : "UJAWNIJ KOLEJNY DOWÓD →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (phase === "przesluchania_a") {
    return (
      <HostShell code={data.room.code} label="PRZESŁUCHANIA">
        <section>
          <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
            ETAP 03 · PRZESŁUCHANIA
          </span>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
            Czas na trudniejsze pytania.
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-orange-50/75">
            Pytajcie po kolei każdą osobę. Pytać może każdy.
          </p>
        </section>

        <InterrogationBoard items={data.interrogations} />

        <section className="akta-action">
          <div>
            <strong className="block text-lg">Kiedy przepytacie wszystkich</strong>
            <span className="mt-1 block text-sm leading-6 text-orange-50/68">
              Odkryjcie kolejne dowody.
            </span>
          </div>
          <PrimaryButton disabled={busy} onClick={onAdvance}>
            {busy ? "OTWIERANIE…" : "OTWÓRZ PACZKĘ DOWODOWĄ B →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (isEvidenceBPhase(phase)) {
    const evidenceB = data.evidence.filter((item) => item.no.startsWith("B-"));
    const allEvidenceB = evidenceB.length >= 5;

    return (
      <HostShell code={data.room.code} label="PACZKA DOWODOWA B">
        <EvidenceStage
          evidence={evidenceB}
          eyebrow="ETAP 04 · PACZKA DOWODOWA B"
          title="Przeczytaj na głos. Czyje alibi właśnie osłabło?"
        />

        {error && <ErrorBox message={error} />}

        {!allEvidenceB && <section className="akta-action">
          <div>
            <strong className="block text-lg">
              {allEvidenceB
                ? "Paczka B jest kompletna"
                : `Ujawnione nowe dowody: ${evidenceB.length} z 5`}
            </strong>
            <span className="mt-1 block text-sm leading-6 text-orange-50/68">
              {allEvidenceB
                ? "Macie już wszystko, czego trzeba, żeby odtworzyć tę noc."
                : "Po każdym dowodzie zapytaj: czyje alibi właśnie się wzmocniło, a czyje osłabło?"}
            </span>
          </div>
          {!allEvidenceB && (
            <PrimaryButton disabled={busy} onClick={onRevealB}>
              {busy ? "CHWILA…" : "UJAWNIJ KOLEJNY DOWÓD →"}
            </PrimaryButton>
          )}
        </section>}

        {allEvidenceB && (
          <section className="akta-action">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[.24em] text-red-300">
                Następny etap
              </span>
              <h2 className="mt-2 text-xl font-black">Rekonstrukcja nocy</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-orange-50/72">
                Każdy gracz wybierze 7 z 9 wydarzeń, ułoży je w kolejności i wskaże sprawcę, motyw oraz to, co miało Was zmylić.
              </p>
            </div>
            <PrimaryButton disabled={busy} onClick={onAdvance}>
              {busy ? "URUCHAMIANIE…" : "ROZPOCZNIJ REKONSTRUKCJĘ →"}
            </PrimaryButton>
          </section>
        )}
      </HostShell>
    );
  }

  if (phase === "rekonstrukcja") {
    const reconstruction = data.reconstruction;
    const submitted = reconstruction?.players.filter((item) => item.submitted).length ?? 0;
    const total = reconstruction?.players.length ?? data.progress.length;
    const allSubmitted = total > 0 && submitted === total;

    return (
      <HostShell code={data.room.code} label="REKONSTRUKCJA NOCY">
        <section className="rounded-[1.8rem] border border-red-400/15 bg-red-950/15 p-6 shadow-2xl sm:p-8">
          <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
            ETAP 05 · REKONSTRUKCJA NOCY
          </span>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
            Teraz każdy buduje własną wersję kluczowych 18 minut.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-orange-50/75">
            Gracze wybierają 7 wydarzeń spośród 9, ustawiają je w kolejności i wskazują, kto ich zdaniem odpowiada za śmierć Marka. Nie pokazuj jeszcze żadnego rozwiązania.
          </p>
          <AktaNocyStageArtwork kind="reconstruction" />
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-[1fr_.75fr]">
          <div className="rounded-[1.5rem] border border-orange-100/10 bg-[#120907]/95 p-5 sm:p-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
                  Przesłane rekonstrukcje
                </span>
                <strong className="mt-1 block text-4xl font-black">{submitted}/{total}</strong>
              </div>
              <span className={`rounded-full border px-3 py-2 text-xs font-black ${
                allSubmitted
                  ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
                  : "border-orange-100/10 bg-white/[.03] text-orange-100/68"
              }`}>
                {allSubmitted ? "WSZYSCY GOTOWI" : "CZEKAMY"}
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/35">
              <i
                className="block h-full rounded-full bg-gradient-to-r from-red-700 to-orange-500 transition-all"
                style={{
                  width: `${total ? Math.round((submitted / total) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="mt-5 space-y-2">
              {reconstruction?.players.map((player) => (
                <div
                  key={player.playerId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-orange-100/8 bg-white/[.025] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-black/30 text-lg">
                      {avatar(player.avatar, player.displayName)}
                    </span>
                    <strong className="truncate text-sm">{player.displayName}</strong>
                  </div>
                  <span className={`text-[11px] font-black uppercase tracking-[.14em] ${
                    player.submitted ? "text-emerald-300" : "text-orange-100/60"
                  }`}>
                    {player.submitted ? "wysłano" : "układa"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-orange-100/10 bg-white/[.025] p-5 sm:p-6">
            <span className="text-[11px] font-black uppercase tracking-[.24em] text-red-300">
              Zasada
            </span>
            <div className="mt-4 space-y-3 text-sm leading-6 text-orange-50/76">
              <p>Każdy wybiera dokładnie 7 wydarzeń. Dwa z dziewięciu są fałszywymi tropami.</p>
              <p>Potem wskazuje podejrzanego, główny motyw i to, co miało Was zmylić.</p>
              <p>Po zebraniu wszystkich odpowiedzi pokażemy nie rozwiązanie, tylko wspólną teorię grupy.</p>
            </div>
          </div>
        </section>

        {error && <ErrorBox message={error} />}

        <section className="akta-action">
          <div>
            <strong className="block text-lg">Wszyscy gotowi?</strong>
            <span className="mt-1 block text-sm text-orange-50/68">
              Pokaż na wspólnym ekranie, jaką teorię zbudowała cała grupa.
            </span>
          </div>
          <PrimaryButton disabled={!allSubmitted || busy} onClick={onAdvance}>
            {busy ? "LICZENIE…" : "POKAŻ WSPÓLNĄ TEORIĘ →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (phase === "rekonstrukcja_wynik") {
    const summary = data.reconstruction?.summary;
    const topSuspect = summary?.suspectRanking[0];
    const topMotive = summary?.motiveRanking[0];
    const topCoverup = summary?.coverupRanking[0];

    return (
      <HostShell code={data.room.code} label="WSPÓLNA TEORIA">
        <section className="rounded-[1.8rem] border border-orange-100/10 bg-[#120907]/95 p-6 shadow-2xl sm:p-8">
          <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
            WYNIK REKONSTRUKCJI
          </span>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
            Tak grupa odtworzyła noc w apartamencie 214.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-orange-50/75">
            To nadal tylko Wasza teoria. System nie potwierdza jeszcze, które elementy są poprawne.
          </p>
        </section>

        {summary && (
          <>
            <section className="mt-6 grid gap-4 lg:grid-cols-3">
              <TheoryCard label="Najczęściej wskazywany podejrzany">
                {topSuspect ? (
                  <>
                    <strong className="block text-2xl">{topSuspect.characterName}</strong>
                    <span className="mt-1 block text-sm text-orange-50/68">
                      grany przez {topSuspect.displayName}
                    </span>
                    <b className="mt-3 block text-red-300">{topSuspect.count}/{summary.total} wskazań</b>
                  </>
                ) : (
                  <span>Brak danych</span>
                )}
              </TheoryCard>

              <TheoryCard label="Najczęściej wskazywany motyw">
                <strong className="block text-xl">{topMotive?.label ?? "Brak danych"}</strong>
                {topMotive && (
                  <b className="mt-3 block text-red-300">{topMotive.count}/{summary.total} wskazań</b>
                )}
              </TheoryCard>

              <TheoryCard label="Co miało Was zmylić">
                <strong className="block text-xl">{topCoverup?.label ?? "Brak danych"}</strong>
                {topCoverup && (
                  <b className="mt-3 block text-red-300">{topCoverup.count}/{summary.total} wskazań</b>
                )}
              </TheoryCard>
            </section>

            <section className="mt-6 rounded-[1.5rem] border border-orange-100/10 bg-[#100806]/90 p-5 sm:p-6">
              <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
                Uśredniona kolejność wydarzeń
              </span>
              <div className="mt-4 space-y-2">
                {summary.consensusTimeline.map((item, index) => (
                  <div
                    key={item.key}
                    className="grid grid-cols-[36px_1fr_auto] items-center gap-3 rounded-xl border border-orange-100/8 bg-white/[.025] p-3"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-red-950/40 text-sm font-black text-red-200">
                      {index + 1}
                    </span>
                    <strong className="text-sm">{item.title}</strong>
                    <span className="text-[11px] font-black text-orange-100/62">
                      {item.count}/{summary.total}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        <section className="akta-action">
          <div>
            <span className="text-[11px] font-black uppercase tracking-[.24em] text-red-300">
              Następny etap
            </span>
            <h2 className="mt-2 text-xl font-black">Akt oskarżenia</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-orange-50/72">
              Każdy prywatnie wskaże sprawcę, motyw i najważniejszy dowód. Po zatwierdzeniu odpowiedzi nie będzie można jej zmienić.
            </p>
          </div>
          <PrimaryButton disabled={busy} onClick={onAdvance}>
            {busy ? "URUCHAMIANIE…" : "ROZPOCZNIJ AKT OSKARŻENIA →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (phase === "akt_oskarzenia") {
    const accusation = data.accusation;
    const submitted = accusation?.players.filter((item) => item.submitted).length ?? 0;
    const total = accusation?.players.length ?? data.progress.length;
    const allSubmitted = total > 0 && submitted === total;

    return (
      <HostShell code={data.room.code} label="AKT OSKARŻENIA">
        <section className="rounded-[1.8rem] border border-red-400/15 bg-red-950/15 p-6 shadow-2xl sm:p-8">
          <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
            ETAP 06 · AKT OSKARŻENIA
          </span>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
            Czas przestać tylko podejrzewać.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-orange-50/75">
            Każdy gracz na własnym telefonie wybiera 1 osobę, 1 motyw i 1 najważniejszy dowód. Odpowiedź zostaje natychmiast zamknięta.
          </p>
          <AktaNocyStageArtwork kind="accusation" />
        </section>

        <section className="mt-6 rounded-[1.5rem] border border-orange-100/10 bg-[#120907]/95 p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
                Złożone akty oskarżenia
              </span>
              <strong className="mt-1 block text-4xl font-black">{submitted}/{total}</strong>
            </div>
            <span className={`rounded-full border px-3 py-2 text-xs font-black ${
              allSubmitted
                ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
                : "border-orange-100/10 bg-white/[.03] text-orange-100/68"
            }`}>
              {allSubmitted ? "WSZYSCY ZDECYDOWALI" : "CZEKAMY"}
            </span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/35">
            <i
              className="block h-full rounded-full bg-gradient-to-r from-red-700 to-orange-500 transition-all"
              style={{ width: `${total ? Math.round((submitted / total) * 100) : 0}%` }}
            />
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {accusation?.players.map((player) => (
              <div
                key={player.playerId}
                className="flex items-center justify-between gap-3 rounded-xl border border-orange-100/8 bg-white/[.025] p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-black/30 text-lg">
                    {avatar(player.avatar, player.displayName)}
                  </span>
                  <strong className="truncate text-sm">{player.displayName}</strong>
                </div>
                <span className={`text-[11px] font-black uppercase tracking-[.14em] ${
                  player.submitted ? "text-emerald-300" : "text-orange-100/60"
                }`}>
                  {player.submitted ? "zamknięte" : "decyduje"}
                </span>
              </div>
            ))}
          </div>
        </section>

        {error && <ErrorBox message={error} />}

        <section className="akta-action">
          <div>
            <strong className="block text-lg">Po tej decyzji nie ma już odwrotu.</strong>
            <span className="mt-1 block text-sm text-orange-50/68">
              Kiedy wszyscy zatwierdzą oskarżenia, rozpocznij finałowe ujawnienie.
            </span>
          </div>
          <PrimaryButton disabled={!allSubmitted || busy} onClick={onAdvance}>
            {busy ? "PRZYGOTOWUJĘ…" : "ROZPOCZNIJ UJAWNIENIE →"}
          </PrimaryButton>
        </section>
      </HostShell>
    );
  }

  if (phase?.startsWith("ujawnienie_") && data.reveal) {
    const reveal = data.reveal;
    const content = reveal.content;
    const summary = data.accusation?.summary;
    const isFinal = reveal.step === 4;

    return (
      <HostShell code={data.room.code} label={`UJAWNIENIE · ${reveal.step}/4`}>
        {reveal.step === 3 && (
          <CulpritCurtain
            code={data.room.code}
            name={content.title}
            label={content.subtitle ?? ""}
            playedBy={reveal.culprit?.displayName}
            voiceSrc={AUDIO.reveal}
            withSound
          />
        )}
        <section className={`overflow-hidden rounded-[2rem] border p-6 shadow-[0_30px_100px_rgba(0,0,0,.6)] sm:p-8 ${
          reveal.step === 3
            ? "border-red-500/35 bg-[#1c0706]"
            : "border-orange-100/10 bg-[#120907]/95"
        }`}>
          <span className="text-[11px] font-black uppercase tracking-[.3em] text-red-300">
            {content.eyebrow}
          </span>
          <h1 className="mt-3 max-w-5xl font-serif text-4xl font-black tracking-[-.04em] sm:text-6xl">
            {content.title}
          </h1>
          {content.subtitle && (
            <p className="mt-2 text-sm font-black uppercase tracking-[.16em] text-orange-300/80">
              {content.subtitle}
            </p>
          )}
          <p className="mt-5 max-w-4xl text-sm leading-7 text-orange-50/80 sm:text-base">
            {content.body}
          </p>

          {reveal.step === 3 && (
            <AktaNocyStageArtwork kind="culprit" />
          )}

          {reveal.step === 4 && (
            <AktaNocyStageArtwork kind="closed" />
          )}

          {reveal.step === 3 && reveal.culprit && (
            <div className="mt-7 rounded-2xl border border-red-400/20 bg-red-950/30 p-5">
              <span className="text-[11px] font-black uppercase tracking-[.2em] text-red-300/70">
                W tej roli
              </span>
              <div className="mt-2 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-black/30 text-xl">
                  {avatar(reveal.culprit.avatar, reveal.culprit.displayName)}
                </span>
                <strong className="text-2xl">{reveal.culprit.displayName}</strong>
              </div>
            </div>
          )}

          {content.bullets && (
            <div className="mt-7 grid gap-3">
              {content.bullets.map((item) => (
                <div key={item} className="rounded-xl border border-orange-100/8 bg-white/[.025] p-4 text-sm leading-6 text-orange-50/76">
                  {item}
                </div>
              ))}
            </div>
          )}

          {content.timeline && (
            <div className="mt-7 space-y-2">
              {content.timeline.map((item) => (
                <div key={`${item.time}-${item.text}`} className="grid grid-cols-[64px_1fr] gap-3 rounded-xl border border-orange-100/8 bg-white/[.025] p-3">
                  <strong className="text-red-300">{item.time}</strong>
                  <span className="text-sm leading-6 text-orange-50/80">{item.text}</span>
                </div>
              ))}
            </div>
          )}

          {content.whyItFits && (
            <div className="mt-7">
              <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
                Co na to wskazywało
              </span>
              <div className="mt-3 grid gap-2">
                {content.whyItFits.map((item) => (
                  <div key={item} className="rounded-xl border border-red-400/10 bg-red-950/15 p-3 text-sm leading-6 text-orange-50/80">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {content.redHerrings && (
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {content.redHerrings.map((item) => (
                <div key={item.name} className="rounded-xl border border-orange-100/8 bg-white/[.025] p-4">
                  <strong className="block text-sm">{item.name}</strong>
                  <span className="mt-2 block text-xs leading-5 text-orange-50/68">{item.truth}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {reveal.step >= 3 && summary && reveal.culprit && (
          <GroupVerdict
            verdict={summary.verdict}
            culpritName={reveal.culprit.displayName}
          />
        )}

        {reveal.step >= 3 && summary && (
          <section className="mt-6 rounded-[1.5rem] border border-orange-100/10 bg-[#100806]/90 p-5 sm:p-6">
            <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
              Wasze akty oskarżenia
            </span>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <TheoryCard label="Trafiony sprawca">
                <strong className="text-2xl">{summary.correctSuspect}/{summary.total}</strong>
              </TheoryCard>
              <TheoryCard label="Trafiony motyw">
                <strong className="text-2xl">{summary.correctMotive}/{summary.total}</strong>
              </TheoryCard>
              <TheoryCard label="Trafiony dowód">
                <strong className="text-2xl">{summary.correctEvidence}/{summary.total}</strong>
              </TheoryCard>
              <TheoryCard label="Pełne oskarżenie">
                <strong className="text-2xl">{summary.fullyCorrect}/{summary.total}</strong>
              </TheoryCard>
            </div>

            {isFinal && (
              <div className="mt-5 space-y-2">
                {summary.results.map((item) => (
                  <div key={item.playerId} className="rounded-xl border border-orange-100/8 bg-white/[.025] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{item.displayName}</strong>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
                        item.fullyCorrect
                          ? "bg-emerald-400/10 text-emerald-200"
                          : item.suspectCorrect
                            ? "bg-orange-400/10 text-orange-200"
                            : "bg-red-400/10 text-red-200"
                      }`}>
                        {item.isCulprit
                          ? "SPRAWCA, GŁOS SIĘ NIE LICZY"
                          : item.fullyCorrect
                          ? "PEŁNE OSKARŻENIE"
                          : item.suspectCorrect && item.motiveCorrect
                            ? "SPRAWCA + MOTYW"
                            : item.suspectCorrect
                              ? "TRAFIONY SPRAWCA"
                              : "BŁĘDNY SPRAWCA"}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-orange-50/68">
                      Oskarżenie: {item.suspect?.characterName ?? "brak"} · {item.motiveLabel}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-orange-50/62">
                      Kluczowy dowód: {item.evidenceNo} · {item.evidenceTitle} · {item.evidenceCorrect ? "trafiony" : "nietrafiony"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {error && <ErrorBox message={error} />}

        {!isFinal ? (
          <section className="akta-action">
            <PrimaryButton disabled={busy} onClick={onAdvance}>
              {busy
                ? "CHWILA…"
                : reveal.step === 1
                  ? "ODTWÓRZ PRAWDZIWE MINUTY →"
                  : reveal.step === 2
                    ? "UJAWNIJ SPRAWCĘ →"
                    : "OTWÓRZ PEŁNE AKTA →"}
            </PrimaryButton>
          </section>
        ) : (
          <section className="akta-action">
            <div>
              <strong className="block text-lg">Sprawa rozwiązana.</strong>
              <span className="mt-1 block text-sm text-orange-50/68">
                Zamknij rozgrywkę, kiedy wszyscy obejrzą pełne akta.
              </span>
            </div>
            <PrimaryButton disabled={busy} onClick={onClose}>
              {busy ? "ZAMYKANIE…" : "ZAMKNIJ SPRAWĘ →"}
            </PrimaryButton>
          </section>
        )}
      </HostShell>
    );
  }

  return (
    <HostShell code={data.room.code} label="ŚLEDZTWO">
      <div className="rounded-2xl border border-orange-100/10 bg-white/[.025] p-6 text-orange-50/75">
        Synchronizujemy kolejny etap śledztwa…
      </div>
    </HostShell>
  );
}

function PlayerView({
  data,
  busy,
  error,
  dossierVisible,
  onOpen,
  onHide,
  onShow,
  onSubmitReconstruction,
  onSubmitAccusation,
}: {
  data: PlayerState;
  busy: boolean;
  error: string;
  dossierVisible: boolean;
  onOpen: () => void;
  onHide: () => void;
  onShow: () => void;
  onSubmitReconstruction: (payload: {
    eventOrder: string[];
    suspectPlayerId: string;
    motiveKey: string;
    coverupKey: string;
  }) => Promise<boolean>;
  onSubmitAccusation: (payload: {
    suspectPlayerId: string;
    motiveKey: string;
    evidenceId: string;
  }) => Promise<boolean>;
}) {
  const phase = data.room.phase;
  const role = data.roleCard;
  const firstOpen = role.dossierOpened;
  const reconstructionStage =
    phase === "rekonstrukcja" || phase === "rekonstrukcja_wynik";
  const accusationStage = phase === "akt_oskarzenia";
  const revealStage = Boolean(phase?.startsWith("ujawnienie_"));
  const publicStage =
    phase === "pierwsze_zeznania" ||
    isEvidencePhase(phase) ||
    phase === "przesluchania_a" ||
    reconstructionStage ||
    accusationStage ||
    revealStage;

  if (revealStage && !dossierVisible) {
    return (
      <PlayerRevealView
        data={data}
        error={error}
        onShowDossier={onShow}
      />
    );
  }

  if (accusationStage && !dossierVisible) {
    return (
      <PlayerAccusationView
        data={data}
        busy={busy}
        error={error}
        onShowDossier={onShow}
        onSubmit={onSubmitAccusation}
      />
    );
  }

  if (reconstructionStage && !dossierVisible) {
    return (
      <PlayerReconstructionView
        data={data}
        busy={busy}
        error={error}
        onShowDossier={onShow}
        onSubmit={onSubmitReconstruction}
      />
    );
  }

  if (publicStage && !dossierVisible) {
    if (isEvidencePhase(phase) || phase === "przesluchania_a") {
      return (
        <PlayerPublicEvidence
          data={data}
          error={error}
          onShowDossier={onShow}
        />
      );
    }

    return (
      <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
        <Backdrop />
        <div className="relative mx-auto max-w-2xl px-5 py-8">
          <TopBar code={data.room.code} label="PIERWSZE ZEZNANIA" />
          <section className="mt-6 rounded-[2rem] border border-orange-100/10 bg-[#120907]/95 p-6 text-center shadow-2xl sm:p-8">
            <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
              ETAP 01
            </span>
            <h1 className="mt-3 font-serif text-4xl font-black">Opowiedz swoją wersję nocy.</h1>
            <p className="mt-4 text-sm leading-7 text-orange-50/75">
              Przedstaw swoją postać i powiedz, gdzie była tej nocy. Nie musisz ujawniać sekretu ani wszystkiego, co wiesz.
            </p>
            <button
              type="button"
              onClick={onShow}
              className="mt-7 rounded-xl border border-orange-100/12 bg-white/[.04] px-5 py-3 text-sm font-black text-orange-50/80"
            >
              PODEJRZYJ SWOJE AKTA
            </button>
            <CastList cast={data.cast} ownPlayerId={data.player.id} />
            {error && <ErrorBox message={error} />}
          </section>
        </div>
      </main>
    );
  }

  if (!dossierVisible) {
    return (
      <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
        <Backdrop />
        <div className="relative mx-auto max-w-xl px-4 py-6 sm:px-5 sm:py-8">
          <TopBar code={data.room.code} label="TWOJE AKTA" />
          <section className="mt-6 w-full rounded-[2rem] border border-orange-200/12 bg-[#140a08]/95 p-6 text-center shadow-[0_36px_100px_rgba(0,0,0,.6)] sm:p-8">
            <span className="text-[11px] font-black uppercase tracking-[.3em] text-red-300">
              ŚCIŚLE TAJNE · TYLKO DLA CIEBIE
            </span>
            <div className="mx-auto mt-7 grid h-24 w-20 place-items-center rounded-xl border border-orange-200/15 bg-[#2a100b] font-serif text-4xl shadow-xl">
              214
            </div>
            <h1 className="mt-6 font-serif text-4xl font-black">Twoje akta osobowe</h1>
            <p className="mt-3 text-sm leading-6 text-orange-50/72">
              Upewnij się, że nikt nie patrzy na Twój ekran. W środku znajdziesz postać, sekret i to, co wiesz tylko Ty.
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={firstOpen ? onShow : onOpen}
              className="mt-7 w-full rounded-2xl bg-gradient-to-r from-red-700 to-orange-600 px-5 py-4 text-sm font-black text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {busy
                ? "OTWIERANIE…"
                : firstOpen
                  ? "OTWÓRZ PONOWNIE"
                  : "OTWÓRZ AKTA"}
            </button>

            <CaseBriefing briefing={APARTAMENT_214_BRIEFING} audioSrc={AUDIO.intro} />

            {error && <ErrorBox message={error} />}
          </section>
        </div>
      </main>
    );
  }

  return (
    <DossierView
      data={data}
      error={error}
      publicStage={publicStage}
      onHide={onHide}
    />
  );
}

function PlayerAccusationView({
  data,
  busy,
  error,
  onShowDossier,
  onSubmit,
}: {
  data: PlayerState;
  busy: boolean;
  error: string;
  onShowDossier: () => void;
  onSubmit: (payload: {
    suspectPlayerId: string;
    motiveKey: string;
    evidenceId: string;
  }) => Promise<boolean>;
}) {
  const draft = `akta-001:${data.room.code}:${data.player.id}:oskarzenie`;
  const [suspectPlayerId, setSuspectPlayerId] = useDraft(`${draft}:osoba`, "");
  const [motiveKey, setMotiveKey] = useDraft(`${draft}:motyw`, "");
  const [evidenceId, setEvidenceId] = useDraft(`${draft}:dowod`, "");
  const submitted = Boolean(data.accusation?.submitted);

  const selectedSuspect = data.cast.find(
    (item) => item.playerId === data.accusation?.suspect_player_id,
  );
  const selectedMotive = data.motiveOptions.find(
    (item) => item.key === data.accusation?.motive_key,
  );
  const selectedEvidence = data.evidence.find(
    (item) => item.id === data.accusation?.evidence_id,
  );

  async function submit() {
    if (!suspectPlayerId || !motiveKey || !evidenceId) return;
    await onSubmit({ suspectPlayerId, motiveKey, evidenceId });
  }

  if (submitted) {
    return (
      <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
        <Backdrop />
        <div className="relative mx-auto max-w-2xl px-5 py-8">
          <TopBar code={data.room.code} label="AKT OSKARŻENIA" />
          <section className="mt-6 rounded-[2rem] border border-emerald-300/15 bg-[#0d120d]/95 p-6 text-center shadow-2xl sm:p-8">
            <span className="text-[11px] font-black uppercase tracking-[.28em] text-emerald-300">
              OSKARŻENIE ZABLOKOWANE
            </span>
            <h1 className="mt-3 font-serif text-4xl font-black">Decyzja została zapisana.</h1>
            <p className="mt-4 text-sm leading-7 text-orange-50/75">
              Nie możesz jej już zmienić. Prowadzący zobaczy tylko, że Twoja odpowiedź jest gotowa.
            </p>

            <div className="mt-6 grid gap-3 text-left">
              <MiniTheory label="Oskarżasz">
                {selectedSuspect
                  ? `${selectedSuspect.characterName} · ${selectedSuspect.displayName}`
                  : "zapisano"}
              </MiniTheory>
              <MiniTheory label="Motyw">
                {selectedMotive?.label ?? "zapisano"}
              </MiniTheory>
              <MiniTheory label="Najważniejszy dowód">
                {selectedEvidence
                  ? `${selectedEvidence.no} · ${selectedEvidence.title}`
                  : "zapisano"}
              </MiniTheory>
            </div>

            <button
              type="button"
              onClick={onShowDossier}
              className="mt-6 rounded-xl border border-orange-100/10 bg-white/[.035] px-5 py-3 text-xs font-black text-orange-50/70"
            >
              OTWÓRZ MOJE AKTA
            </button>
          </section>
          {error && <ErrorBox message={error} />}
        </div>
      </main>
    );
  }

  const ready = Boolean(suspectPlayerId && motiveKey && evidenceId);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <TopBar code={data.room.code} label="AKT OSKARŻENIA" />

        <section className="mt-6 rounded-[1.8rem] border border-red-400/15 bg-red-950/15 p-5 sm:p-6">
          <span className="text-[11px] font-black uppercase tracking-[.26em] text-red-300">
            ETAP 06
          </span>
          <h1 className="mt-2 font-serif text-3xl font-black sm:text-4xl">
            Wskaż sprawcę. Teraz naprawdę.
          </h1>
          <p className="mt-3 text-sm leading-6 text-orange-50/74">
            Wybierz 1 osobę, 1 motyw i 1 najważniejszy dowód. Po zatwierdzeniu odpowiedź zostanie zamknięta i nie będzie można jej edytować.
          </p>
          <PlayerCaseTools data={data} />
        </section>

        <ChoiceSection label="Kogo oskarżasz?">
          <div className="grid gap-2 sm:grid-cols-2">
            {data.cast.map((member) => (
              <button
                key={member.playerId}
                type="button"
                onClick={() => setSuspectPlayerId(member.playerId)}
                className={`rounded-xl border p-3 text-left transition ${
                  suspectPlayerId === member.playerId
                    ? "border-red-400/35 bg-red-950/25"
                    : "border-orange-100/10 bg-white/[.025]"
                }`}
              >
                <strong className="block text-sm">{member.characterName}</strong>
                <span className="mt-1 block text-[11px] text-orange-50/62">
                  {member.characterLabel} · {member.displayName}
                </span>
              </button>
            ))}
          </div>
        </ChoiceSection>

        <ChoiceSection label="Jaki był główny motyw?">
          <div className="grid gap-2">
            {data.motiveOptions.map((option) => (
              <ChoiceButton
                key={option.key}
                selected={motiveKey === option.key}
                onClick={() => setMotiveKey(option.key)}
              >
                {option.label}
              </ChoiceButton>
            ))}
          </div>
        </ChoiceSection>

        <ChoiceSection label="Który dowód jest dla Ciebie najważniejszy?">
          <div className="grid gap-2">
            {data.evidence.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setEvidenceId(item.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  evidenceId === item.id
                    ? "border-red-400/35 bg-red-950/25"
                    : "border-orange-100/10 bg-white/[.025]"
                }`}
              >
                <span className="text-[11px] font-black uppercase tracking-[.18em] text-orange-300/80">
                  {item.no}
                </span>
                <strong className="mt-1 block text-sm">{item.title}</strong>
              </button>
            ))}
          </div>
        </ChoiceSection>

        {error && <ErrorBox message={error} />}

        <div className="sticky bottom-3 mt-6 rounded-2xl border border-red-400/15 bg-[#100806]/95 p-3 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            disabled={!ready || busy}
            onClick={() => void submit()}
            className="w-full rounded-xl bg-gradient-to-r from-red-700 to-orange-600 px-5 py-4 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-35"
          >
            {busy ? "ZAPISUJĘ…" : "ZATWIERDŹ I ZABLOKUJ OSKARŻENIE"}
          </button>
        </div>

      </div>
    </main>
  );
}

function PlayerRevealView({
  data,
  error,
  onShowDossier,
}: {
  data: PlayerState;
  error: string;
  onShowDossier: () => void;
}) {
  const reveal = data.reveal;

  if (!reveal) {
    return (
      <main className="min-h-screen bg-[#070504] text-[#f8eee2]">
        <div className="mx-auto max-w-2xl px-5 py-20 text-center text-sm text-orange-50/75">
          Czekamy na kolejny krok prowadzącego…
        </div>
      </main>
    );
  }

  const content = reveal.content;
  const verdict = data.accusationVerdict;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <TopBar code={data.room.code} label={`UJAWNIENIE · ${reveal.step}/4`} />

        {reveal.step === 3 && (
          <CulpritCurtain
            code={data.room.code}
            name={content.title}
            label={content.subtitle ?? ""}
            playedBy={reveal.culprit?.displayName}
            voiceSrc={AUDIO.reveal}
            withSound={false}
          />
        )}
        <section className={`mt-6 overflow-hidden rounded-[2rem] border p-6 shadow-[0_30px_90px_rgba(0,0,0,.55)] sm:p-8 ${
          reveal.step === 3
            ? "border-red-500/35 bg-[#1c0706]"
            : "border-orange-200/12 bg-[#130a08]"
        }`}>
          <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
            {content.eyebrow}
          </span>
          <h1 className="mt-3 font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
            {content.title}
          </h1>
          {content.subtitle && (
            <p className="mt-2 text-xs font-black uppercase tracking-[.16em] text-orange-300/80">
              {content.subtitle}
            </p>
          )}
          <p className="mt-5 text-sm leading-7 text-orange-50/80">{content.body}</p>

          {(reveal.step === 1 || reveal.step === 2) && (
            <AktaNocyStageArtwork kind="reveal" />
          )}

          {reveal.step === 3 && (
            <AktaNocyStageArtwork kind="culprit" />
          )}

          {reveal.step === 4 && (
            <AktaNocyStageArtwork kind="closed" />
          )}

          {reveal.step === 3 && reveal.culprit && (
            <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-950/30 p-5">
              <span className="text-[11px] font-black uppercase tracking-[.18em] text-red-300/65">
                W tej roli
              </span>
              <div className="mt-2 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-black/30 text-xl">
                  {avatar(reveal.culprit.avatar, reveal.culprit.displayName)}
                </span>
                <strong className="text-xl">{reveal.culprit.displayName}</strong>
              </div>
            </div>
          )}

          {content.bullets && (
            <div className="mt-6 grid gap-2">
              {content.bullets.map((item) => (
                <div key={item} className="rounded-xl border border-orange-100/8 bg-white/[.025] p-3 text-sm leading-6 text-orange-50/75">
                  {item}
                </div>
              ))}
            </div>
          )}

          {content.timeline && (
            <div className="mt-6 space-y-2">
              {content.timeline.map((item) => (
                <div key={`${item.time}-${item.text}`} className="grid grid-cols-[58px_1fr] gap-3 rounded-xl border border-orange-100/8 bg-white/[.025] p-3">
                  <strong className="text-red-300">{item.time}</strong>
                  <span className="text-sm leading-6 text-orange-50/80">{item.text}</span>
                </div>
              ))}
            </div>
          )}

          {content.whyItFits && (
            <div className="mt-6 space-y-2">
              {content.whyItFits.map((item) => (
                <div key={item} className="rounded-xl border border-red-400/10 bg-red-950/15 p-3 text-sm leading-6 text-orange-50/76">
                  {item}
                </div>
              ))}
            </div>
          )}

          {content.redHerrings && (
            <div className="mt-6 grid gap-2">
              {content.redHerrings.map((item) => (
                <div key={item.name} className="rounded-xl border border-orange-100/8 bg-white/[.025] p-3">
                  <strong className="block text-sm">{item.name}</strong>
                  <span className="mt-1 block text-xs leading-5 text-orange-50/65">{item.truth}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {reveal.step >= 3 && data.groupVerdict && reveal.culprit && (
          <GroupVerdict verdict={data.groupVerdict} culpritName={reveal.culprit.displayName} />
        )}

        {reveal.step >= 3 && verdict && reveal.culprit?.playerId === data.player.id && (
          <section className="mt-5 rounded-[1.5rem] border border-red-400/25 bg-red-950/30 p-5 text-sm leading-6 text-orange-50/80">
            To była Twoja rola. Wygrywasz, jeśli sprawcę wskazała najwyżej połowa pozostałych graczy.{data.playMode === "auto" ? "" : " Wynik widać na wspólnym ekranie."}
          </section>
        )}

        {reveal.step >= 3 && verdict && reveal.culprit?.playerId !== data.player.id && (
          <section className="mt-5 rounded-[1.5rem] border border-orange-100/10 bg-[#100806]/90 p-5">
            <span className="text-[11px] font-black uppercase tracking-[.22em] text-orange-300/80">
              Twój akt oskarżenia
            </span>
            <div className="mt-4 grid gap-3">
              <MiniTheory label="Sprawca">
                {verdict.suspect?.characterName ?? "brak"} · {verdict.suspectCorrect ? "trafiony" : "nietrafiony"}
              </MiniTheory>
              <MiniTheory label="Motyw">
                {verdict.motiveLabel} · {verdict.motiveCorrect ? "trafiony" : "nietrafiony"}
              </MiniTheory>
              <MiniTheory label="Wybrany dowód">
                {verdict.evidenceNo} · {verdict.evidenceTitle} · {verdict.evidenceCorrect ? "trafiony" : "nietrafiony"}
              </MiniTheory>
            </div>
          </section>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs text-orange-50/62">
            {reveal.step === 4
              ? "Prowadzący może teraz zamknąć sprawę."
              : "Dalej przechodzi prowadzący."}
          </span>
          <button
            type="button"
            onClick={onShowDossier}
            className="rounded-xl border border-orange-100/10 bg-white/[.035] px-4 py-3 text-xs font-black text-orange-50/70"
          >
            MOJE AKTA
          </button>
        </div>

        {error && <ErrorBox message={error} />}
      </div>
    </main>
  );
}

function PlayerReconstructionView({
  data,
  busy,
  error,
  onShowDossier,
  onSubmit,
}: {
  data: PlayerState;
  busy: boolean;
  error: string;
  onShowDossier: () => void;
  onSubmit: (payload: {
    eventOrder: string[];
    suspectPlayerId: string;
    motiveKey: string;
    coverupKey: string;
  }) => Promise<boolean>;
}) {
  const draft = `akta-001:${data.room.code}:${data.player.id}:rekonstrukcja`;
  const [selectedEvents, setSelectedEvents] = useDraft<string[]>(`${draft}:wydarzenia`, []);
  const [suspectPlayerId, setSuspectPlayerId] = useDraft(`${draft}:osoba`, "");
  const [motiveKey, setMotiveKey] = useDraft(`${draft}:motyw`, "");
  const [coverupKey, setCoverupKey] = useDraft(`${draft}:zmylka`, "");
  const eventByKey = useMemo(
    () => new Map(data.reconstructionEvents.map((item) => [item.key, item])),
    [data.reconstructionEvents],
  );

  const resultPhase = data.room.phase === "rekonstrukcja_wynik";
  const submitted = Boolean(data.reconstruction?.submitted);

  function toggleEvent(key: string) {
    setSelectedEvents((current) => {
      if (current.includes(key)) {
        return current.filter((item) => item !== key);
      }
      if (current.length >= 7) return current;
      return [...current, key];
    });
  }

  function moveEvent(index: number, direction: -1 | 1) {
    setSelectedEvents((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function submit() {
    if (
      selectedEvents.length !== 7 ||
      !suspectPlayerId ||
      !motiveKey ||
      !coverupKey
    ) {
      return;
    }

    await onSubmit({
      eventOrder: selectedEvents,
      suspectPlayerId,
      motiveKey,
      coverupKey,
    });
  }

  if (submitted || resultPhase) {
    const suspect = data.cast.find(
      (item) => item.playerId === data.reconstruction?.suspect_player_id,
    );
    const motive = data.motiveOptions.find(
      (item) => item.key === data.reconstruction?.motive_key,
    );
    const coverup = data.coverupOptions.find(
      (item) => item.key === data.reconstruction?.coverup_key,
    );

    return (
      <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
        <Backdrop />
        <div className="relative mx-auto max-w-2xl px-5 py-8">
          <TopBar code={data.room.code} label="REKONSTRUKCJA NOCY" />
          <section className="mt-6 rounded-[2rem] border border-emerald-300/15 bg-[#0d120d]/95 p-6 text-center shadow-2xl sm:p-8">
            <span className="text-[11px] font-black uppercase tracking-[.28em] text-emerald-300">
              TEORIA ZAPISANA
            </span>
            <h1 className="mt-3 font-serif text-4xl font-black">
              {resultPhase ? "Wspólna teoria jest już na ekranie." : "Czekamy na pozostałych."}
            </h1>
            <p className="mt-4 text-sm leading-7 text-orange-50/75">
              Twoja rekonstrukcja pozostaje tajna do momentu, w którym prowadzący pokaże zbiorczy wynik.
            </p>

            {data.reconstruction && (
              <div className="mt-6 grid gap-3 text-left">
                <MiniTheory label="Podejrzany">
                  {suspect
                    ? `${suspect.characterName}, ${suspect.displayName}`
                    : "zapisano"}
                </MiniTheory>
                <MiniTheory label="Motyw">
                  {motive?.label ?? "zapisano"}
                </MiniTheory>
                <MiniTheory label="Co miało Was zmylić">
                  {coverup?.label ?? "zapisano"}
                </MiniTheory>
              </div>
            )}

            <button
              type="button"
              onClick={onShowDossier}
              className="mt-6 rounded-xl border border-orange-100/10 bg-white/[.035] px-5 py-3 text-xs font-black text-orange-50/70"
            >
              OTWÓRZ MOJE AKTA
            </button>
          </section>
          {error && <ErrorBox message={error} />}
        </div>
      </main>
    );
  }

  const ready =
    selectedEvents.length === 7 &&
    Boolean(suspectPlayerId) &&
    Boolean(motiveKey) &&
    Boolean(coverupKey);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <TopBar code={data.room.code} label="REKONSTRUKCJA NOCY" />

        <section className="mt-6 rounded-[1.8rem] border border-red-400/15 bg-red-950/15 p-5 sm:p-6">
          <span className="text-[11px] font-black uppercase tracking-[.26em] text-red-300">
            ETAP 05
          </span>
          <h1 className="mt-2 font-serif text-3xl font-black sm:text-4xl">
            Odtwórz 18 najważniejszych minut.
          </h1>
          <p className="mt-3 text-sm leading-6 text-orange-50/74">
            Wybierz 7 z 9 wydarzeń, które Twoim zdaniem naprawdę miały miejsce, i ustaw je po kolei. Dwa są fałszywe.
          </p>
          <PlayerCaseTools data={data} />
        </section>

        <section className="mt-5 rounded-[1.5rem] border border-orange-100/10 bg-[#120907]/95 p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
              Twoja kolejność
            </span>
            <b className={selectedEvents.length === 7 ? "text-emerald-300" : "text-orange-100/65"}>
              {selectedEvents.length}/7
            </b>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="mt-4 text-sm text-orange-50/62">
              Wybieraj wydarzenia poniżej. Kolejność wyboru możesz później zmienić.
            </p>
          ) : (
            <div className="mt-4 space-y-2">
              {selectedEvents.map((key, index) => {
                const event = eventByKey.get(key);
                if (!event) return null;

                return (
                  <div
                    key={key}
                    className="grid grid-cols-[34px_1fr_auto] items-center gap-3 rounded-xl border border-orange-100/8 bg-white/[.025] p-3"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-red-950/40 text-sm font-black text-red-200">
                      {index + 1}
                    </span>
                    <div>
                      <strong className="block text-sm">{event.title}</strong>
                      <span className="mt-1 block text-[11px] leading-4 text-orange-50/62">
                        {event.copy}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveEvent(index, -1)}
                        className="h-10 w-11 rounded-md border border-orange-100/10 text-xs disabled:opacity-20"
                      >
                        <span aria-label="Przesuń wyżej">↑</span>
                      </button>
                      <button
                        type="button"
                        disabled={index === selectedEvents.length - 1}
                        onClick={() => moveEvent(index, 1)}
                        className="h-10 w-11 rounded-md border border-orange-100/10 text-xs disabled:opacity-20"
                      >
                        <span aria-label="Przesuń niżej">↓</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-5">
          <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
            Wszystkie wydarzenia
          </span>
          <div className="mt-3 grid gap-3">
            {data.reconstructionEvents.map((event) => {
              const selectedIndex = selectedEvents.indexOf(event.key);
              const selected = selectedIndex >= 0;
              const blocked = !selected && selectedEvents.length >= 7;

              return (
                <button
                  key={event.key}
                  type="button"
                  disabled={blocked}
                  onClick={() => toggleEvent(event.key)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-red-400/35 bg-red-950/25"
                      : "border-orange-100/10 bg-white/[.025]"
                  } disabled:opacity-35`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <strong className="text-sm">{event.title}</strong>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${
                      selected
                        ? "bg-red-500/15 text-red-200"
                        : "bg-white/[.04] text-orange-50/60"
                    }`}>
                      {selected ? `#${selectedIndex + 1}` : "WYBIERZ"}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-orange-50/65">{event.copy}</p>
                </button>
              );
            })}
          </div>
        </section>

        <ChoiceSection label="Kto jest najbardziej podejrzany?">
          <div className="grid gap-2 sm:grid-cols-2">
            {data.cast.map((member) => (
              <button
                key={member.playerId}
                type="button"
                onClick={() => setSuspectPlayerId(member.playerId)}
                className={`rounded-xl border p-3 text-left ${
                  suspectPlayerId === member.playerId
                    ? "border-red-400/35 bg-red-950/25"
                    : "border-orange-100/10 bg-white/[.025]"
                }`}
              >
                <strong className="block text-sm">{member.characterName}</strong>
                <span className="mt-1 block text-[11px] text-orange-50/62">
                  {member.characterLabel} · {member.displayName}
                </span>
              </button>
            ))}
          </div>
        </ChoiceSection>

        <ChoiceSection label="Jaki był główny motyw?">
          <div className="grid gap-2">
            {data.motiveOptions.map((option) => (
              <ChoiceButton
                key={option.key}
                selected={motiveKey === option.key}
                onClick={() => setMotiveKey(option.key)}
              >
                {option.label}
              </ChoiceButton>
            ))}
          </div>
        </ChoiceSection>

        <ChoiceSection label="Co sprawca zrobił, żeby Was zmylić?">
          <div className="grid gap-2">
            {data.coverupOptions.map((option) => (
              <ChoiceButton
                key={option.key}
                selected={coverupKey === option.key}
                onClick={() => setCoverupKey(option.key)}
              >
                {option.label}
              </ChoiceButton>
            ))}
          </div>
        </ChoiceSection>

        {error && <ErrorBox message={error} />}

        <div className="sticky bottom-3 mt-6 rounded-2xl border border-orange-100/10 bg-[#100806]/95 p-3 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            disabled={!ready || busy}
            onClick={() => void submit()}
            className="w-full rounded-xl bg-gradient-to-r from-red-700 to-orange-600 px-5 py-4 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-35"
          >
            {busy ? "ZAPISUJĘ…" : "ZATWIERDŹ REKONSTRUKCJĘ"}
          </button>
        </div>
      </div>
    </main>
  );
}

function PlayerPublicEvidence({
  data,
  error,
  onShowDossier,
}: {
  data: PlayerState;
  error: string;
  onShowDossier: () => void;
}) {
  const interrogation = data.room.phase === "przesluchania_a";
  const evidenceBStage = isEvidenceBPhase(data.room.phase);
  const visibleEvidence = evidenceBStage
    ? data.evidence.filter((item) => item.no.startsWith("B-"))
    : data.evidence;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <TopBar
          code={data.room.code}
          label={
            interrogation
              ? "PRZESŁUCHANIA"
              : evidenceBStage
                ? "PACZKA DOWODOWA B"
                : "PACZKA DOWODOWA A"
          }
        />

        {interrogation && (
          <section className="mt-6 rounded-[1.5rem] border border-red-400/15 bg-red-950/20 p-5">
            <span className="text-[11px] font-black uppercase tracking-[.24em] text-red-300">
              PRZESŁUCHANIA
            </span>
            <h1 className="mt-2 text-2xl font-black">Prowadzący będzie teraz zadawał bardziej precyzyjne pytania.</h1>
            <p className="mt-2 text-sm leading-6 text-orange-50/72">
              Odpowiadaj zgodnie ze swoją postacią. Możesz zatajać sekret i blefować, ale nie dopisuj nowych faktów sprzecznych z aktami.
            </p>
          </section>
        )}

        {evidenceBStage && (
          <section className="mt-6 rounded-[1.25rem] border border-orange-100/10 bg-white/[.025] p-4 text-xs leading-5 text-orange-50/68">
            Poniżej widzisz nowe dowody. Najnowszy jest zawsze na górze. Wcześniejsze znajdziesz na dole strony.
          </section>
        )}

        <EvidenceCards evidence={visibleEvidence} compact />

        {evidenceBStage && (
          <EarlierEvidence
            evidence={data.evidence.filter((item) => item.no.startsWith("A-"))}
          />
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onShowDossier}
            className="rounded-xl border border-orange-100/10 bg-white/[.035] px-5 py-3 text-xs font-black text-orange-50/70"
          >
            OTWÓRZ MOJE AKTA
          </button>
        </div>

        {error && <ErrorBox message={error} />}
      </div>
    </main>
  );
}

function DossierCard({
  role,
  statements = false,
}: {
  role: RoleCard;
  statements?: boolean;
}) {
  return (
        <section
          className={`mt-6 overflow-hidden rounded-[2rem] border shadow-[0_30px_90px_rgba(0,0,0,.55)] ${
            role.isCulprit
              ? "border-red-500/30 bg-[#190706]"
              : "border-orange-200/12 bg-[#130a08]"
          }`}
        >
          <div className="border-b border-orange-100/10 p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-[.28em] text-orange-300/80">
                  Twoja postać
                </span>
                <h1 className="mt-2 font-serif text-4xl font-black tracking-[-.035em] sm:text-5xl">
                  {role.name}
                </h1>
                <p className="mt-2 text-sm font-bold uppercase tracking-[.12em] text-orange-200/80">
                  {role.shortLabel}
                </p>
              </div>
              <span
                className={`rounded-lg border px-3 py-2 text-[11px] font-black uppercase tracking-[.2em] ${
                  role.isCulprit
                    ? "rotate-[2deg] border-red-400/50 bg-red-500/10 text-red-200"
                    : "border-emerald-300/20 bg-emerald-300/8 text-emerald-200"
                }`}
              >
                {role.isCulprit ? "JESTEŚ SPRAWCĄ" : "NIE JESTEŚ SPRAWCĄ"}
              </span>
            </div>
            <p className="mt-5 text-base leading-7 text-orange-50/82">{role.publicBio}</p>
          </div>

          {role.isCulprit && role.culpritBriefing && (
            <div className="border-b border-red-400/15 bg-red-950/30 p-6 sm:p-8">
              <span className="text-[11px] font-black uppercase tracking-[.28em] text-red-300">
                Najważniejsza informacja
              </span>
              <p className="mt-3 text-sm font-bold leading-7 text-red-50/85">
                {role.culpritBriefing}
              </p>
            </div>
          )}

          <div className="grid gap-0 md:grid-cols-2">
            <DossierSection label="Twój sekret" strong>
              <p>{role.privateSecret}</p>
            </DossierSection>
            <DossierSection label="Twój cel">
              <p>{role.objective}</p>
            </DossierSection>
          </div>

          <DossierSection label="Co wiesz">
            <ul className="space-y-3">
              {role.privateKnowledge.map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-red-400/70" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </DossierSection>

          <DossierSection label="Twoja oś czasu">
            <div className="space-y-3">
              {role.timeline.map((item) => {
                const [time, ...rest] = item.split(",");
                return (
                  <div key={item} className="grid grid-cols-[58px_1fr] gap-3">
                    <strong className="text-orange-300/70">{time}</strong>
                    <span>{rest.join(",").trim()}</span>
                  </div>
                );
              })}
            </div>
          </DossierSection>

          <DossierSection label={statements ? "Powiedz teraz" : "Twoja wersja na pierwsze zeznania"}>
            <p className="font-bold text-orange-50/80">{role.openingStatement}</p>
          </DossierSection>
        </section>
  );
}

// Pasek na telefonie gracza: postać i dowody bez wychodzenia z formularza.
function PlayerCaseTools({ data }: { data: PlayerState }) {
  const [open, setOpen] = useState<"akta" | "dowody" | null>(null);
  return (
    <>
      <CaseToolbar
        evidenceCount={data.evidence.length}
        onDossier={() => setOpen("akta")}
        onEvidence={() => setOpen("dowody")}
      />
      {open === "akta" && (
        <AktaSheet title="Moja postać · nie pokazuj ekranu" onClose={() => setOpen(null)}>
          <DossierCard role={data.roleCard} />
        </AktaSheet>
      )}
      {open === "dowody" && (
        <AktaSheet title="Wszystkie dowody" onClose={() => setOpen(null)}>
          <EvidenceCards evidence={data.evidence} compact inOrder />
        </AktaSheet>
      )}
    </>
  );
}

function EarlierEvidence({ evidence }: { evidence: Evidence[] }) {
  const [open, setOpen] = useState(false);
  if (!evidence.length) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-12 w-full rounded-xl border border-orange-100/12 bg-white/[.04] px-5 py-3 text-xs font-black text-orange-50/80"
      >
        🔎 Wcześniejsze dowody ({evidence.length})
      </button>
      {open && (
        <AktaSheet title="Wcześniejsze dowody" onClose={() => setOpen(false)}>
          <EvidenceCards evidence={evidence} compact inOrder />
        </AktaSheet>
      )}
    </>
  );
}

// Gracz czyta swoją postać, a na wspólnym ekranie coś się zmieniło.
function NewEvidenceNotice({
  evidence,
  phase,
  onShow,
}: {
  evidence: Evidence[];
  phase: string | null;
  onShow: () => void;
}) {
  const [start] = useState({ count: evidence.length, phase });
  if (start.phase === phase) return null;
  const isNewEvidence = isEvidencePhase(phase);
  return (
    <button
      type="button"
      onClick={onShow}
      className="sticky top-3 z-40 mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-red-300/40 bg-red-800 px-5 py-4 text-left text-sm font-black text-white shadow-2xl"
    >
      <span>{isNewEvidence ? "Jest nowy dowód." : "Zaczął się nowy etap."}</span>
      <span>Zobacz →</span>
    </button>
  );
}

function DossierView({
  data,
  error,
  publicStage,
  onHide,
}: {
  data: PlayerState;
  error: string;
  publicStage: boolean;
  onHide: () => void;
}) {
  const role = data.roleCard;
  const statements = data.room.phase === "pierwsze_zeznania";

  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="relative mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <TopBar code={data.room.code} label="TWOJE AKTA" />
        <NewEvidenceNotice evidence={data.evidence} phase={data.room.phase} onShow={onHide} />

        <DossierCard role={role} statements={statements} />

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="rounded-xl border border-orange-100/10 bg-white/[.025] p-4 text-xs leading-5 text-orange-50/68">
            Możesz przemilczać swoje sekrety i blefować, ale nie wymyślaj nowych faktów sprzecznych z kartą postaci.
          </div>
          <button
            type="button"
            onClick={onHide}
            className="rounded-xl border border-orange-100/10 bg-black/30 px-5 py-3 text-xs font-black text-orange-50/70"
          >
            {publicStage ? "WRÓĆ DO ŚLEDZTWA" : "UKRYJ AKTA"}
          </button>
        </div>

        {error && <ErrorBox message={error} />}
      </div>
    </main>
  );
}

// Wspólny ekran: jeden duży dowód naraz. Wcześniejsze są pod przyciskami.
function EvidenceStage({
  evidence,
  eyebrow,
  title,
}: {
  evidence: Evidence[];
  eyebrow: string;
  title: string;
}) {
  const [opened, setOpened] = useState<Evidence | null>(null);
  const latest = evidence.at(-1);
  const earlier = evidence.slice(0, -1);

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="text-[11px] font-black uppercase tracking-[.2em] text-red-300">
          {eyebrow}
        </span>
        <span className="text-xs text-orange-50/70">{title}</span>
      </div>
      {earlier.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs text-orange-50/70">Wcześniejsze:</span>
          {earlier.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setOpened(item)}
              className="min-h-11 rounded-xl border border-orange-100/15 bg-white/[.05] px-4 py-2 text-left text-xs font-bold text-orange-50/85 transition hover:bg-white/[.1]"
            >
              {item.no} · {item.title}
            </button>
          ))}
        </div>
      )}
      {latest && <HostEvidence item={latest} />}
      {opened && (
        <AktaSheet title={`${opened.no} · ${opened.title}`} onClose={() => setOpened(null)}>
          <HostEvidence item={opened} />
        </AktaSheet>
      )}
    </>
  );
}

function HostEvidence({ item }: { item: Evidence }) {
  const [preview, setPreview] = useState(false);
  return (
    <article className="mt-4 grid gap-6 rounded-[1.5rem] border border-red-400/20 bg-[#140907] p-4 sm:p-6 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-9">
      <div>
        <button
          type="button"
          onClick={() => setPreview(true)}
          className="block w-full overflow-hidden rounded-xl border border-orange-100/10"
          aria-label={`Powiększ dokument ${item.no}`}
        >
          <AktaNocyEvidenceArtwork id={item.id} />
        </button>
        <p className="mt-2 text-center text-[11px] text-orange-50/65">Kliknij dokument, żeby go powiększyć</p>
        <AktaAudio src={AKTA_NOCY_EVIDENCE_AUDIO[item.id]} label="Odtwórz nagranie" />
      </div>
      <div>
        <span className="text-[11px] font-black uppercase tracking-[.2em] text-orange-300">
          Dowód {item.no}
        </span>
        <h1 className="mt-2 font-serif text-3xl font-black">{item.title}</h1>
        <p className="mt-3 text-base leading-7 text-orange-50/90">{item.summary}</p>
        <p className="mt-5 rounded-xl border-l-4 border-red-500 bg-red-950/50 px-5 py-4 text-lg font-bold leading-7 text-orange-50">
          {item.question}
        </p>
        <ul className="mt-5 space-y-2.5">
          {item.details.map((detail) => (
            <li key={detail} className="flex gap-3 text-sm leading-6 text-orange-50/80">
              <span className="text-red-400">•</span>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
      </div>
      {preview && (
        <AktaSheet title={`${item.no} · ${item.title}`} onClose={() => setPreview(false)}>
          <AktaNocyEvidenceArtwork id={item.id} className="rounded-xl" />
        </AktaSheet>
      )}
    </article>
  );
}

function EvidenceCards({
  evidence,
  compact = false,
  inOrder = false,
}: {
  evidence: Evidence[];
  compact?: boolean;
  inOrder?: boolean;
}) {
  // W trakcie odsłaniania najnowszy dowód jest pierwszy, żeby nikt go nie szukał.
  const latestId = inOrder ? undefined : evidence.at(-1)?.id;
  const ordered = inOrder ? evidence : [...evidence].reverse();
  const [preview, setPreview] = useState<Evidence | null>(null);

  return (
    <>
      <div className={`mt-6 grid gap-4 ${compact ? "" : "lg:grid-cols-2"}`}>
        {ordered.map((item) => {
          const latest = item.id === latestId;
          return (
            <article
              key={item.id}
              className={`relative overflow-hidden rounded-[1.5rem] border p-5 sm:p-6 ${
                latest
                  ? "border-red-400/25 bg-red-950/20 shadow-[0_20px_65px_rgba(127,29,29,.16)]"
                  : "border-orange-100/10 bg-[#100806]/90"
              }`}
            >
              {latest && evidence.length > 1 && (
                <span className="absolute right-4 top-4 z-10 rounded-full border border-red-400/20 bg-red-500/10 px-2.5 py-1 text-[11px] font-black uppercase tracking-[.18em] text-red-200">
                  nowy
                </span>
              )}
              <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
                DOWÓD {item.no}
              </span>
              <h2 className="mt-2 pr-14 text-2xl font-black">{item.title}</h2>
              <p className="mt-1 text-xs font-bold text-orange-100/62">
                {item.source}{item.time ? ` · ${item.time}` : ""}
              </p>

              <button
                type="button"
                onClick={() => setPreview(item)}
                className="group mt-5 block w-full overflow-hidden rounded-2xl border border-orange-100/10 bg-black/35 text-left shadow-[0_16px_50px_rgba(0,0,0,.32)]"
              >
                <AktaNocyEvidenceArtwork
                  id={item.id}
                  className="transition duration-300 group-hover:scale-[1.008]"
                />
                <span className="flex items-center justify-end border-t border-orange-100/10 bg-black/45 px-4 py-3 text-[11px] font-black uppercase tracking-[.15em] text-orange-50/70">
                  powiększ dokument ↗
                </span>
              </button>

              <AktaAudio
                src={AKTA_NOCY_EVIDENCE_AUDIO[item.id]}
                label="Odtwórz nagranie"
                hint="Najlepiej na jednym urządzeniu, na głos."
              />

              <p className="mt-4 text-sm leading-7 text-orange-50/82">{item.summary}</p>

              <div className="mt-4 space-y-2">
                {item.details.map((detail) => (
                  <div
                    key={detail}
                    className="flex gap-3 rounded-xl border border-orange-100/7 bg-black/15 p-3 text-xs leading-5 text-orange-50/74"
                  >
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange-300/50" />
                    <span>{detail}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-l-2 border-red-500/45 pl-4 text-sm font-bold leading-6 text-orange-100/80">
                {item.question}
              </div>
            </article>
          );
        })}
      </div>

      {preview && (
        <AktaSheet
          title={`${preview.no} · ${preview.title}`}
          onClose={() => setPreview(null)}
        >
          <p className="mb-3 text-center text-xs text-orange-50/78 sm:hidden">
            Przesuwaj palcem, żeby zobaczyć cały dokument.
          </p>
          <div className="overflow-x-auto rounded-xl">
            <AktaNocyEvidenceArtwork
              id={preview.id}
              className="min-w-[640px] rounded-xl"
            />
          </div>
        </AktaSheet>
      )}
    </>
  );
}

function Roster({ progress }: { progress: HostProgress[] }) {
  return (
    <div className="rounded-[1.8rem] border border-orange-100/10 bg-[#0d0807]/95 p-5 sm:p-6">
      <span className="text-[11px] font-black uppercase tracking-[.26em] text-orange-300/80">
        Uczestnicy
      </span>
      <div className="mt-4 space-y-2">
        {progress.map((player) => (
          <div
            key={player.player_id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-orange-100/8 bg-white/[.025] p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black/30 text-xl">
                {avatar(player.avatar, player.display_name)}
              </span>
              <strong className="truncate text-sm text-orange-50/85">
                {player.display_name}
              </strong>
            </div>
            <span
              className={`text-[11px] font-black uppercase tracking-[.14em] ${
                player.dossier_opened ? "text-emerald-300" : "text-orange-100/60"
              }`}
            >
              {player.dossier_opened ? "akta otwarte" : "czeka"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HostShell({
  code,
  label,
  children,
}: {
  code: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#070504] text-[#f8eee2]">
      <Backdrop />
      <div className="akta-host relative mx-auto max-w-6xl px-4 py-4 sm:px-8">
        <TopBar code={code} label={label} host />
        <div className="mt-5">{children}</div>
        <div className="mt-10 flex flex-wrap gap-3">
          <AktaAmbience src={AUDIO.ambience} />
          <ExitGameLink />
        </div>
      </div>
    </main>
  );
}

function DossierSection({
  label,
  strong = false,
  children,
}: {
  label: string;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`border-b border-orange-100/8 p-6 sm:p-8 ${
        strong ? "bg-orange-950/15" : ""
      }`}
    >
      <span className="text-[11px] font-black uppercase tracking-[.26em] text-orange-300/80">
        {label}
      </span>
      <div className="mt-3 text-sm leading-7 text-orange-50/80">{children}</div>
    </section>
  );
}

function TheoryCard({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.5rem] border border-orange-100/10 bg-[#100806]/90 p-5">
      <span className="text-[11px] font-black uppercase tracking-[.2em] text-orange-300/80">
        {label}
      </span>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function MiniTheory({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-orange-100/8 bg-white/[.025] p-3">
      <span className="text-[11px] font-black uppercase tracking-[.18em] text-orange-300/80">
        {label}
      </span>
      <strong className="mt-1 block text-sm text-orange-50/78">{children}</strong>
    </div>
  );
}

function ChoiceSection({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-5 rounded-[1.5rem] border border-orange-100/10 bg-[#100806]/90 p-5">
      <span className="text-[11px] font-black uppercase tracking-[.24em] text-orange-300/80">
        {label}
      </span>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ChoiceButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border p-3 text-left text-sm font-bold transition ${
        selected
          ? "border-red-400/35 bg-red-950/25 text-orange-50"
          : "border-orange-100/10 bg-white/[.025] text-orange-50/78"
      }`}
    >
      {children}
    </button>
  );
}

function PrimaryButton({
  disabled,
  onClick,
  children,
}: {
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="shrink-0 rounded-xl bg-gradient-to-r from-red-700 to-orange-600 px-5 py-3 text-sm font-black text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function TopBar({ code, label, host = false }: { code: string; label: string; host?: boolean }) {
  return (
    <header className="flex items-center gap-3 rounded-2xl border border-orange-100/10 bg-[#100806]/90 px-4 py-3 backdrop-blur-xl sm:px-5">
      <div className="min-w-0 flex-1">
        <span className="text-[11px] font-black uppercase tracking-[.25em] text-red-300">
          {host ? "AKTA NOCY · EKRAN PROWADZĄCEGO" : "AKTA NOCY"}
        </span>
        <strong className="mt-1 block text-sm">{label}</strong>
      </div>
      <div className="text-right">
        <small className="block text-[11px] font-black uppercase tracking-[.2em] text-orange-100/62">
          KOD POKOJU
        </small>
        <b className="kod-pokoju text-lg tracking-[.18em]">{code}</b>
      </div>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("zagraj:co-teraz"))}
        aria-label="Co robimy teraz? Pokaż pomoc"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-orange-200/20 bg-[#2a100b] font-serif text-xl font-black text-orange-200 transition hover:bg-[#3a1710]"
      >
        ?
      </button>
    </header>
  );
}

function Backdrop() {
  return (
    <>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(194,65,12,.18),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(127,29,29,.16),transparent_27%),radial-gradient(circle_at_50%_100%,rgba(120,53,15,.11),transparent_32%)]" />
      <div className="pointer-events-none fixed inset-0 opacity-[.11] [background-image:linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] [background-size:42px_42px]" />
    </>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="mt-4 rounded-xl border border-red-400/20 bg-red-950/25 p-3 text-sm font-bold text-red-200">
      {message}
    </div>
  );
}
