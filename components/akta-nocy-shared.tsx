"use client";

import WyslijWynik from "@/components/wyslij-wynik";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AKTA_NOCY_STAMP_SOUND } from "@/lib/akta-nocy-audio";
import type { AktaNocyBriefing } from "@/lib/akta-nocy-briefing";

/* ---------- pomocnicze ---------- */

export function plural(count: number, one: string, few: string, many: string) {
  if (count === 1) return `${count} ${one}`;
  const last = count % 10;
  const teens = count % 100;
  return last >= 2 && last <= 4 && !(teens >= 12 && teens <= 14)
    ? `${count} ${few}`
    : `${count} ${many}`;
}

// Zapamiętuje niewysłane wybory gracza. Przeżywają odświeżenie strony
// i podejrzenie akt.
export function useDraft<T>(storageKey: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // Brak pamięci przeglądarki nie może blokować gry.
    }
  }, [storageKey, value]);

  return [value, setValue] as const;
}

// Nowy etap zawsze zaczyna się od góry ekranu.
export function useScrollTopOnChange(value: string | null | undefined) {
  const previous = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (previous.current !== undefined && previous.current !== value) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    previous.current = value;
  }, [value]);
}

export function ExitGameLink({ className = "" }: { className?: string }) {
  return (
    <a
      href="/"
      onClick={(event) => {
        if (
          !window.confirm(
            "Wyjść z gry? Śledztwo dalej trwa. Wrócisz do niego tym samym linkiem lub kodem pokoju.",
          )
        ) {
          event.preventDefault();
        }
      }}
      className={`inline-flex rounded-full border border-white/10 px-4 py-2.5 text-xs font-bold text-white/50 ${className}`}
    >
      Wyjdź z gry
    </a>
  );
}

/* ---------- okno na cały ekran ---------- */

export function AktaSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Zamykamy tylko okno, które jest na wierzchu.
      const sheets = document.querySelectorAll("[data-akta-sheet]");
      if (sheets[sheets.length - 1]?.contains(closeRef.current)) {
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-akta-sheet
      className="fixed inset-0 z-[140] flex flex-col bg-[#060403] text-[#f8eee2]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0d0807] px-4 py-3">
        <strong className="min-w-0 truncate text-sm">{title}</strong>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-full border border-white/20 bg-white/[.06] px-4 py-2.5 text-xs font-black text-white"
        >
          ZAMKNIJ ×
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-8 sm:py-6">
        <div className="mx-auto max-w-3xl">{children}</div>
      </div>
    </div>
  );
}

/* ---------- pomoc podczas decyzji ---------- */

export function CaseToolbar({
  evidenceCount,
  onEvidence,
  onDossier,
}: {
  evidenceCount: number;
  onEvidence?: () => void;
  onDossier?: () => void;
}) {
  const button =
    "min-h-12 flex-1 rounded-xl border border-white/12 bg-white/[.05] px-3 py-3 text-xs font-black text-white/85";
  return (
    <div className="mt-4 flex gap-2">
      {onDossier && (
        <button type="button" onClick={onDossier} className={button}>
          📁 Moja postać
        </button>
      )}
      {onEvidence && evidenceCount > 0 && (
        <button type="button" onClick={onEvidence} className={button}>
          🔎 Dowody ({evidenceCount})
        </button>
      )}
    </div>
  );
}

/* ---------- dźwięk ---------- */

const audioCache = new Map<string, Promise<boolean>>();

function audioExists(src: string) {
  let known = audioCache.get(src);
  if (!known) {
    known = fetch(src, { method: "HEAD" })
      .then(
        (response) =>
          response.ok &&
          (response.headers.get("content-type") ?? "").startsWith("audio"),
      )
      .catch(() => false);
    audioCache.set(src, known);
  }
  return known;
}

function useAudioAvailable(src: string | undefined) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!src) return;
    let active = true;
    void audioExists(src).then((ok) => {
      if (active) setAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, [src]);
  return available;
}

export function AktaAudio({
  src,
  label,
  hint,
}: {
  src: string | undefined;
  label: string;
  hint?: string;
}) {
  const available = useAudioAvailable(src);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  // Etap może się zmienić w trakcie nagrania. Tło wraca wtedy do głośności.
  useEffect(() => () => duckAmbience(false), []);
  const [progress, setProgress] = useState(0);

  if (!src || !available) return null;

  return (
    <div className="mt-4 flex items-center gap-4 rounded-2xl border border-red-300/20 bg-red-950/30 p-4">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onPlay={() => {
          setPlaying(true);
          duckAmbience(true);
        }}
        onPause={() => {
          setPlaying(false);
          duckAmbience(false);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
        }}
      />
      <button
        type="button"
        aria-label={playing ? `Zatrzymaj: ${label}` : `Odtwórz: ${label}`}
        onClick={() => {
          const audio = ref.current;
          if (!audio) return;
          if (playing) audio.pause();
          else void audio.play().catch(() => setPlaying(false));
        }}
        className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-red-600 to-orange-600 text-xl text-white"
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <div className="min-w-0 flex-1">
        <strong className="block text-sm">{label}</strong>
        {hint && <span className="mt-0.5 block text-xs text-white/55">{hint}</span>}
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <i
            className="block h-full rounded-full bg-red-400"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

// Ciche tło dla wspólnego ekranu. Włącza je prowadzący. Dźwięk żyje poza
// komponentem, żeby nie urywał się przy przejściu do kolejnego etapu.
const AMBIENCE_VOLUME = 0.6;
let ambience: HTMLAudioElement | null = null;
let ambienceMounts = 0;

function duckAmbience(quiet: boolean) {
  if (ambience) ambience.volume = quiet ? 0.12 : AMBIENCE_VOLUME;
}

export function AktaAmbience({ src }: { src: string }) {
  const available = useAudioAvailable(src);
  const [on, setOn] = useState(() => Boolean(ambience && !ambience.paused));

  useEffect(() => {
    ambienceMounts += 1;
    return () => {
      ambienceMounts -= 1;
      // Po zamknięciu sprawy przycisk znika na stałe, więc wyłączamy też tło.
      window.setTimeout(() => {
        if (ambienceMounts === 0) ambience?.pause();
      }, 500);
    };
  }, []);

  if (!available) return null;

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        if (on) {
          ambience?.pause();
          setOn(false);
          return;
        }
        if (!ambience) {
          ambience = new Audio(src);
          ambience.loop = true;
        }
        duckAmbience(false);
        void ambience
          .play()
          .then(() => setOn(true))
          .catch(() => setOn(false));
      }}
      className="inline-flex rounded-full border border-white/10 px-4 py-2.5 text-xs font-bold text-white/60"
    >
      {on ? "🔊 Wyłącz odgłosy tła" : "🔈 Włącz odgłosy tła"}
    </button>
  );
}

/* ---------- wprowadzenie ---------- */

export function CaseBriefing({
  briefing,
  audioSrc,
}: {
  briefing: AktaNocyBriefing;
  audioSrc: string;
}) {
  return (
    <section className="akta-briefing mt-6 rounded-2xl border border-white/10 bg-black/40 p-5 text-left sm:p-6">
      <span className="text-[11px] font-black uppercase tracking-[.2em] text-red-300">
        Co się stało
      </span>
      <strong className="mt-2 block font-serif text-2xl leading-tight">
        {briefing.victim}
      </strong>
      <span className="mt-1 block text-sm text-white/55">{briefing.place}</span>
      <div className="mt-4 space-y-3 text-base leading-7 text-white/80">
        {briefing.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="font-bold text-orange-100">{briefing.task}</p>
      </div>
      <AktaAudio src={audioSrc} label="Posłuchaj wprowadzenia" />
    </section>
  );
}

export function CastList({
  cast,
  ownPlayerId,
}: {
  cast: Array<{
    playerId: string;
    displayName: string;
    characterName: string;
    characterLabel: string;
  }>;
  ownPlayerId?: string;
}) {
  if (!cast.length) return null;
  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4 text-left sm:p-5">
      <span className="text-[11px] font-black uppercase tracking-[.2em] text-white/50">
        Kto jest kim
      </span>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {cast.map((person) => (
          <div
            key={person.playerId}
            className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[.03] p-3"
          >
            <span className="akta-mono grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-orange-200/20 bg-[#2a100b] font-serif text-sm font-black text-orange-100">
              {person.characterName
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <span className="min-w-0">
              <strong className="block text-sm">{person.characterName}</strong>
              <span className="block text-xs leading-5 text-white/55">
                {person.characterLabel} · {person.playerId === ownPlayerId ? "to Ty" : person.displayName}
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// Przesłuchania na wspólnym ekranie: jedna osoba naraz, dużymi literami.
export function InterrogationBoard({
  items,
}: {
  items: Array<{
    playerId: string;
    displayName: string;
    characterName: string;
    characterLabel: string;
    headline: string;
    prompts: string[];
    pressurePoint: string;
  }>;
}) {
  const [index, setIndex] = useState(0);
  const current = items[Math.min(index, items.length - 1)];
  if (!current) return null;
  const last = index >= items.length - 1;

  return (
    <section className="mt-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Kogo teraz pytacie">
        {items.map((item, position) => (
          <button
            key={item.playerId}
            type="button"
            aria-pressed={position === index}
            onClick={() => setIndex(position)}
            className={`min-h-11 rounded-xl border px-4 py-2 text-xs font-bold transition ${
              position === index
                ? "border-red-400/60 bg-red-900 text-white"
                : "border-white/12 bg-white/[.05] text-white/75 hover:bg-white/[.1]"
            }`}
          >
            {item.characterName}
          </button>
        ))}
      </div>
      <article className="mt-4 rounded-[1.5rem] border border-white/12 bg-black/35 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-black uppercase tracking-[.18em] text-orange-300">
              Osoba {index + 1} z {items.length}
            </span>
            <h2 className="mt-1 font-serif text-3xl font-black">{current.characterName}</h2>
            <p className="mt-1 text-sm text-white/70">
              {current.characterLabel} · gra: {current.displayName}
            </p>
          </div>
          {!last && (
            <button
              type="button"
              onClick={() => setIndex(index + 1)}
              className="min-h-12 rounded-xl border border-orange-200/30 bg-[#2a100b] px-5 py-3 text-sm font-black text-orange-100"
            >
              Następna osoba →
            </button>
          )}
        </div>
        <ol className="mt-5 space-y-3">
          {current.prompts.map((prompt, position) => (
            <li key={prompt} className="flex gap-4 rounded-xl bg-white/[.05] px-5 py-4 text-lg font-bold leading-7">
              <span className="text-red-400">{position + 1}.</span>
              <span>{prompt}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-white/70">Na koniec: {current.pressurePoint}</p>
      </article>
    </section>
  );
}

/* ---------- ujawnienie sprawcy ---------- */

export function CulpritCurtain({
  code,
  name,
  label,
  playedBy,
  voiceSrc,
  withSound,
}: {
  code: string;
  name: string;
  label: string;
  playedBy?: string;
  voiceSrc: string;
  withSound: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [named, setNamed] = useState(false);
  const close = useCallback(() => setVisible(false), []);

  useEffect(() => {
    const key = `akta-ujawnienie:${code}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Bez pamięci przeglądarki kurtyna po prostu pokaże się jeszcze raz.
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = reduced ? 0 : 2600;
    const sounds: HTMLAudioElement[] = [];
    const play = async (src: string) => {
      if (!withSound || !(await audioExists(src))) return;
      const audio = new Audio(src);
      sounds.push(audio);
      void audio.play().catch(() => undefined);
    };

    setVisible(true);
    void play(voiceSrc);
    const nameTimer = window.setTimeout(() => {
      setNamed(true);
    }, wait);
    // Dźwięk ma trafić w chwilę, gdy pieczątka uderza w ekran.
    const stampTimer = window.setTimeout(
      () => void play(AKTA_NOCY_STAMP_SOUND),
      wait + (reduced ? 0 : 900),
    );
    const endTimer = window.setTimeout(close, wait + 4200);

    return () => {
      window.clearTimeout(nameTimer);
      window.clearTimeout(stampTimer);
      window.clearTimeout(endTimer);
      sounds.forEach((audio) => audio.pause());
    };
    // Kurtyna uruchamia się raz, przy wejściu w etap ujawnienia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={close}
      aria-label="Pomiń animację"
      className="akta-curtain fixed inset-0 z-[150] grid place-items-center bg-black px-6 text-center text-[#fff0dd]"
    >
      {!named ? (
        <span className="akta-curtain-wait font-serif text-3xl italic text-white/70 sm:text-5xl">
          Za to, co się stało, odpowiada…
        </span>
      ) : (
        <span className="block">
          <span className="akta-curtain-name block font-serif text-6xl font-black leading-none sm:text-8xl">
            {name}
          </span>
          <span className="mt-4 block text-sm font-bold uppercase tracking-[.2em] text-orange-200/70">
            {label}
          </span>
          {playedBy && (
            <span className="mt-2 block text-lg text-white/70">w tej roli: {playedBy}</span>
          )}
          <span className="akta-curtain-stamp mt-9 inline-block rounded-md border-4 border-red-500 px-6 py-3 text-2xl font-black tracking-[.2em] text-red-400 sm:text-4xl">
            SPRAWCA
          </span>
        </span>
      )}
    </button>
  );
}

export function GroupVerdict({
  verdict,
  culpritName,
}: {
  verdict: { detectives: number; correct: number; groupWins: boolean } | undefined;
  culpritName: string;
}) {
  if (!verdict || !verdict.detectives) return null;
  return (
    <section
      className={`mt-6 rounded-2xl border p-5 text-center sm:p-7 ${
        verdict.groupWins
          ? "border-emerald-300/30 bg-emerald-950/40"
          : "border-red-400/30 bg-red-950/40"
      }`}
    >
      <span className="text-[11px] font-black uppercase tracking-[.2em] text-white/60">
        Wynik gry
      </span>
      <strong className="mt-2 block font-serif text-3xl sm:text-4xl">
        {verdict.groupWins ? "Wygrywa grupa!" : `Wygrywa sprawca: ${culpritName}!`}
      </strong>
      <p className="mt-2 text-sm leading-6 text-white/70">
        Sprawcę wskazało {verdict.correct} z {verdict.detectives}. Do zwycięstwa grupa
        potrzebuje więcej niż połowy głosów. Głosu sprawcy nie liczymy.
      </p>
      {/* Bez nazwiska sprawcy: znajomi mogą jeszcze zagrać tę samą sprawę. */}
      <WyslijWynik
        game="akta-nocy"
        gameTitle="Akta Nocy"
        label="Trafne oskarżenia"
        score={`${verdict.correct}/${verdict.detectives}`}
        headline={verdict.groupWins ? "Sprawa rozwiązana." : "Sprawca się wywinął."}
        text={verdict.groupWins ? "Rozwiązaliśmy sprawę w Aktach Nocy. A Wy znajdziecie sprawcę?" : "W Aktach Nocy sprawca nas ograł. A Wy go znajdziecie?"}
        path="/gry/akta-nocy"
        background="#fb923c"
        challenge="A Wy go znajdziecie?"
      />
    </section>
  );
}
