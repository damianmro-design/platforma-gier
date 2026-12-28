"use client";

import { DAILY_NAME } from "@/lib/daily-name";
import MobileMenu from "@/components/mobile-menu";
import GameArt from "@/components/game-art";
import { GrasGreeter, GrasSection } from "@/components/gras-greeter";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CatalogGame } from "@/lib/zagraj-catalog-defaults";
import { joinRoom } from "./room-actions";
import AccountMenu from "./account-menu";
import FloorOwnerTestButton from "@/components/floor-owner-test-button";
import PolowanieOwnerTestButton from "@/components/polowanie-owner-test-button";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { gameMediaUrl } from "@/lib/zagraj-media";
import { subscribeToCatalogRefresh } from "@/lib/zagraj-catalog-refresh";
import { InlineRoomError } from "@/components/room-error-notice";

type Accent = "gold" | "pink" | "yellow" | "cyan" | "red" | "violet";
type Art = "millionaire" | "floor" | "people" | "agent" | "crime" | "word" | "duo" | "cipher" | "auction";
type CategoryFilter = "all" | "funny" | "strategic" | "team" | "long" | "duo" | "big" | "short" | "notv";
type MoodFilter = "laugh" | "think" | "compete" | "cooperate";
type GameFilterState = {
  category: CategoryFilter;
  playerCount: number | null;
  maxTime: number | null;
  mood: MoodFilter | null;
};

type GameCardProps = {
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  players: string;
  time: string;
  tags: string[];
  accent: Accent;
  art: Art;
  coverPath?: string;
  href?: string;
  external?: boolean;
  status: "hit" | "new" | "soon";
  authHandoff?: "polowanie";
  minPlayers: number;
  maxPlayers: number;
  minTime: number;
  maxTime: number;
  categories: Array<Exclude<CategoryFilter, "all" | "long">>;
  moods: MoodFilter[];
};

const accentMap: Record<Accent, {
  border: string;
  glow: string;
  button: string;
  label: string;
}> = {
  gold: {
    border: "border-amber-300/30 hover:border-amber-300/70",
    glow: "from-amber-300/20 via-amber-400/5 to-transparent",
    button: "from-amber-300 to-yellow-500 text-zinc-950",
    label: "text-amber-200",
  },
  pink: {
    border: "border-fuchsia-400/30 hover:border-fuchsia-300/70",
    glow: "from-fuchsia-400/20 via-pink-500/8 to-transparent",
    button: "from-fuchsia-400 via-pink-500 to-cyan-400 text-white",
    label: "text-fuchsia-200",
  },
  yellow: {
    border: "border-yellow-300/35 hover:border-yellow-200/75",
    glow: "from-yellow-300/25 via-orange-400/8 to-transparent",
    button: "from-yellow-300 to-orange-400 text-zinc-950",
    label: "text-yellow-200",
  },
  cyan: {
    border: "border-cyan-400/30 hover:border-cyan-300/70",
    glow: "from-cyan-300/20 via-sky-500/8 to-transparent",
    button: "from-cyan-300 to-blue-500 text-zinc-950",
    label: "text-cyan-200",
  },
  red: {
    border: "border-red-400/30 hover:border-red-300/70",
    glow: "from-red-400/20 via-orange-500/8 to-transparent",
    button: "from-red-400 to-orange-500 text-white",
    label: "text-red-200",
  },
  violet: {
    border: "border-violet-400/30 hover:border-violet-300/70",
    glow: "from-violet-400/20 via-indigo-500/8 to-transparent",
    button: "from-violet-400 to-indigo-500 text-white",
    label: "text-violet-200",
  },
};

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M5 12h13m-5-5 5 5-5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M16 19v-1.7a3.3 3.3 0 0 0-3.3-3.3H7.3A3.3 3.3 0 0 0 4 17.3V19m15-5.2a3 3 0 0 1 2 2.8V19m-11-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6-1a2.5 2.5 0 1 0 0-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

async function openPolowanieWithAccount(href: string) {
  const supabase = createPartyPlayAuthClient();
  const { data } = await supabase.auth.getSession();
  const session = data.session;

  if (!session) {
    window.location.assign(href);
    return;
  }

  const hash = new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    next: "/",
  });

  window.location.assign(
    `${href.replace(/\/$/, "")}/auth/import#${hash.toString()}`,
  );
}

async function openFloorWithAccount(href: string) {
  const supabase = createPartyPlayAuthClient();
  const { data } = await supabase.auth.getSession();
  const session = data.session;

  if (!session) {
    window.location.assign(href);
    return;
  }

  const hash = new URLSearchParams({
    access_token: session.access_token,
  });

  window.location.assign(
    `${href.replace(/\/$/, "")}/#${hash.toString()}`,
  );
}

// Czego potrzeba poza telefonami. Pokazujemy to na karcie, żeby nikt nie zaczynał gry bez telewizora.
const SCREEN_NEEDS: Record<string, { text: string; strong: boolean }> = {
  "zakrecone-haslo": { text: "📺 potrzebny TV lub laptop", strong: true },
  "floor-party": { text: "📺 potrzebny TV lub laptop", strong: true },
  "co-ludzie-powiedza": { text: "📺 przyda się TV lub laptop", strong: false },
  "pod-przykrywka": { text: "📺 przyda się TV lub laptop", strong: false },
  "polowanie-na-milionera": { text: "📺 TV lub prowadzący", strong: false },
  "tylko-my": { text: "📱 wystarczą telefony", strong: false },
  "szyfr": { text: "📱 wystarczą telefony", strong: false },
  "va-banque": { text: "📱 wystarczą telefony", strong: false },
  "akta-nocy": { text: "📱 wystarczą telefony", strong: false },
};

// Kto prowadzi: jedno, spójne określenie na wszystkich kartach.
const HOST_INFO: Record<string, string> = {
  "zakrecone-haslo": "🙌 bez prowadzącego",
  "tylko-my": "🙌 bez prowadzącego",
  "szyfr": "🙌 bez prowadzącego",
  "va-banque": "🙌 bez prowadzącego",
  "floor-party": "🎤 prowadzący albo Graś",
  "co-ludzie-powiedza": "🎤 prowadzący albo Graś",
  "pod-przykrywka": "🎤 prowadzący albo Graś",
  "akta-nocy": "🎤 prowadzący albo Graś",
};

// Na start lekkie gry, które łatwo odpalić od razu; duże wieczorne na końcu.
const HOME_ORDER = ["zakrecone-haslo", "floor-party", "tylko-my", "co-ludzie-powiedza", "pod-przykrywka", "szyfr", "va-banque", "akta-nocy", "polowanie-na-milionera"];

// Etykiety, które powtarzają informację o ekranie albo prowadzącym, pomijamy na karcie.
const REPEATED_TAG = /(ekran|tv|telewizor|telefon|prowadz|automat|bez wspólnego)/i;

function GameCard(props: GameCardProps) {
  const accent = accentMap[props.accent];
  const statusLabel = props.status === "soon" ? "Wkrótce" : null;
  const tags = props.tags.filter((tag) => !REPEATED_TAG.test(tag)).slice(0, 2);

  const content = (
    <>
      <div className="relative">
        {gameMediaUrl(props.coverPath) ? (
          <div className="relative h-56 overflow-hidden bg-[#05060b]">
            <img src={gameMediaUrl(props.coverPath)!} alt="" loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]"/>
            <div className="absolute inset-0 bg-gradient-to-t from-[#090b13] via-[#090b13]/10 to-transparent"/>
          </div>
        ) : <GameArt type={props.art} />}
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${accent.glow}`} />
        {statusLabel && (
          <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-black uppercase tracking-[.16em] text-white backdrop-blur-md">
            {statusLabel}
          </span>
        )}
      </div>

      <div className="p-5">
        <p className={`text-[11px] font-black uppercase tracking-[.24em] ${accent.label}`}>{props.eyebrow}</p>
        <h3 className="mt-2 text-2xl font-black tracking-[-.04em] text-white">{props.title}</h3>
        <p className="mt-2 min-h-12 text-[15px] leading-6 text-zinc-300">{props.description}</p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] font-bold text-zinc-200">
          <span className="inline-flex items-center gap-1.5"><UsersIcon />{props.players}</span>
          <span className="inline-flex items-center gap-1.5"><ClockIcon />{props.time}</span>
          {SCREEN_NEEDS[props.slug] && (
            <span className={"inline-flex items-center gap-1.5 " + (SCREEN_NEEDS[props.slug].strong ? "text-amber-200" : "text-zinc-300")}>
              {SCREEN_NEEDS[props.slug].text}
            </span>
          )}
          {HOST_INFO[props.slug] && <span className="inline-flex items-center gap-1.5">{HOST_INFO[props.slug]}</span>}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span key={tag} className="rounded-full border border-white/10 bg-white/[.035] px-2.5 py-1 text-xs font-bold text-zinc-300">
              {tag}
            </span>
          ))}
        </div>

        {props.href ? (
          <span className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-4 py-3 text-sm font-black transition group-hover:brightness-110 ${accent.button}`}>
            Graj <Arrow />
          </span>
        ) : (
          <span className="mt-5 flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm font-black text-zinc-500">
            Wkrótce na platformie
          </span>
        )}
      </div>
    </>
  );

  const className = `group block overflow-hidden rounded-[1.75rem] border bg-[#0b0d17] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_80px_rgba(0,0,0,.45)] ${accent.border}`;

  if (!props.href) {
    return <article className={className}>{content}</article>;
  }

  if (props.external) {
    return (
      <a
        href={props.href}
        className={className}
        onClick={
          props.slug === "floor-party"
            ? (event) => {
                event.preventDefault();
                void openFloorWithAccount(props.href!);
              }
            : props.authHandoff === "polowanie"
              ? (event) => {
                  event.preventDefault();
                  void openPolowanieWithAccount(props.href!);
                }
              : undefined
        }
      >
        {content}
      </a>
    );
  }

  return <Link href={props.href} className={className}>{content}</Link>;
}

function matchesGame(game: GameCardProps, filters: GameFilterState) {
  if (filters.playerCount != null && (filters.playerCount < game.minPlayers || filters.playerCount > game.maxPlayers)) {
    return false;
  }

  if (filters.maxTime != null && game.minTime > filters.maxTime) {
    return false;
  }

  if (filters.mood != null && !game.moods.includes(filters.mood)) {
    return false;
  }

  if (filters.category === "long") return game.minTime >= 60;
  if (filters.category === "duo") return game.minPlayers <= 2;
  if (filters.category === "big") return game.maxPlayers >= 10;
  if (filters.category === "short") return game.minTime <= 30;
  if (filters.category === "notv") return SCREEN_NEEDS[game.slug]?.text.startsWith("📱") ?? false;

  if (filters.category !== "all" && !game.categories.includes(filters.category)) {
    return false;
  }

  return true;
}

function FilteredGameCard({
  filters,
  ...props
}: GameCardProps & { filters: GameFilterState }) {
  if (!matchesGame(props, filters)) return null;
  return <GameCard {...props} />;
}

export default function HomeClient({ initialCatalog = [] }: { initialCatalog?: CatalogGame[] }) {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [playerCount, setPlayerCount] = useState("");
  const [maxTime, setMaxTime] = useState("");
  const [mood, setMood] = useState<MoodFilter | "">("");
  // Katalog przychodzi już z serwera (widzą go Google i podglądy linków),
  // a w przeglądarce jest tylko odświeżany.
  const [catalog, setCatalog] = useState<CatalogGame[]>(initialCatalog);
  const [catalogLoading, setCatalogLoading] = useState(initialCatalog.length === 0);
  const [catalogError, setCatalogError] = useState("");

  useEffect(() => {
    let mounted = true;
    let current: AbortController | null = null;
    let lastRequestAt = 0;

    const reloadCatalog = (force = false) => {
      if (!mounted) return;
      const now = Date.now();
      // Visibility and focus often fire together. A publication notification
      // bypasses the throttle so a newly published card is never missed.
      if (!force && now - lastRequestAt < 1000) return;
      lastRequestAt = now;
      current?.abort();
      const controller = new AbortController();
      current = controller;

      void fetch("/api/games/catalog", { signal: controller.signal, cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("Katalog gier jest chwilowo niedostępny.");
          return response.json();
        })
        .then((data: unknown) => {
          if (!Array.isArray(data) || !data.every((entry) =>
            entry && typeof entry === "object" &&
            typeof entry.title === "string" && typeof entry.slug === "string" &&
            Array.isArray(entry.tags) && Array.isArray(entry.categories) && Array.isArray(entry.moods)
          )) throw new Error("Otrzymano nieprawidłowe dane katalogu.");
          if (mounted && !controller.signal.aborted) {
            setCatalog(data as CatalogGame[]);
            setCatalogError("");
          }
        })
        .catch((error: Error) => {
          if (mounted && !controller.signal.aborted && error.name !== "AbortError") {
            setCatalogError(error.message);
          }
        })
        .finally(() => {
          if (mounted && !controller.signal.aborted) setCatalogLoading(false);
        });
    };

    reloadCatalog(true);
    const unsubscribe = subscribeToCatalogRefresh((reason) => {
      reloadCatalog(reason === "published");
    });
    return () => {
      mounted = false;
      unsubscribe();
      current?.abort();
    };
  }, []);

  const filters: GameFilterState = {
    category,
    playerCount: playerCount ? Number(playerCount) : null,
    maxTime: maxTime ? Number(maxTime) : null,
    mood: mood || null,
  };

  const sortedCatalog = [...catalog].sort((a, b) => {
    const ia = HOME_ORDER.indexOf(a.slug), ib = HOME_ORDER.indexOf(b.slug);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });


  return (
    <main className="min-h-screen overflow-x-clip bg-[#050713] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_12%_0%,rgba(124,58,237,.22),transparent_28%),radial-gradient(circle_at_88%_15%,rgba(14,165,233,.18),transparent_26%),radial-gradient(circle_at_50%_100%,rgba(236,72,153,.13),transparent_30%)]" />
      <div className="pointer-events-none fixed inset-0 opacity-[.16] [background-image:linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] [background-size:44px_44px]" />

      <div className="relative z-10">
        <header className="sticky top-0 z-30 border-b border-white/8 bg-[#050713]/76 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-8 sm:py-4">
            <a href="#top" className="flex items-center" aria-label="zaGRAj">
              <img
                src="/zagraj-logo.webp"
                alt="zaGRAj"
                className="h-7 w-auto sm:h-11"
              />
            </a>

            <nav className="hidden items-center gap-7 whitespace-nowrap text-sm font-bold text-zinc-400 xl:flex">
              <a href="#gry" className="transition hover:text-white">Gry</a>
              <a href="#jak-to-dziala" className="transition hover:text-white">Jak to działa</a>
                            <Link href="/inspiracje" className="transition hover:text-white">Inspiracje</Link>
              <Link href="/zagadka" className="text-orange-200 transition hover:text-white">🔥 {DAILY_NAME}</Link>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <a href="#dolacz" className="whitespace-nowrap rounded-xl border border-white/12 bg-white/[.04] px-2.5 py-2 text-xs font-black sm:px-4 sm:py-2.5 text-zinc-200 transition hover:bg-white/[.08]">
                <span className="sm:hidden">Kod</span><span className="hidden sm:inline">Mam kod</span>
              </a>
              <AccountMenu />
              <MobileMenu links={[{ href: "#gry", label: "Gry" }, { href: "#jak-to-dziala", label: "Jak to działa" }, { href: "/inspiracje", label: "Inspiracje" }, { href: "/zagadka", label: `🔥 ${DAILY_NAME}`, accent: true }]} hideFrom="xl:hidden" />
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-7xl px-5 pt-4 sm:px-8">
          <Link href="/zagadka" className="group flex items-center justify-between gap-3 rounded-2xl border border-orange-300/25 bg-gradient-to-r from-orange-500/15 via-violet-600/15 to-cyan-500/10 px-4 py-3 transition hover:border-orange-300/50">
            <span className="text-sm font-bold text-zinc-100"><span className="mr-1">🔥</span> <strong className="font-black text-orange-200">{DAILY_NAME}</strong> · nowe hasło codziennie, zbieraj serię i żetony</span>
            <span className="shrink-0 text-sm font-black text-white transition group-hover:translate-x-0.5">Graj →</span>
          </Link>
        </div>
        <div className="space-y-3">
          <PolowanieOwnerTestButton />
          <FloorOwnerTestButton />
        </div>

        <section id="top" className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 pb-10 pt-8 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:gap-12 lg:pb-14 lg:pt-14">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2 text-[13px] font-black text-zinc-100">
              {["🎉 Za darmo", "📱 Bez instalowania", "👥 2–20 osób"].map((chip) => (
                <span key={chip} className="rounded-full border border-white/12 bg-white/[.05] px-3 py-1.5">{chip}</span>
              ))}
            </div>

            <h1 className="mt-5 max-w-3xl text-[2.6rem] font-black leading-[.98] tracking-[-.055em] text-white sm:text-6xl xl:text-7xl">
              Gry na domówkę, które <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">odpalasz w minutę.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-lg font-medium leading-8 text-zinc-300 sm:text-xl">
              Telefony są pilotami, telewizor albo laptop planszą. Mniej patrzenia w ekran, więcej grania ze sobą. Nie macie prowadzącego? Poprowadzi Graś.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="#gry" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-7 py-4 text-base font-black shadow-[0_18px_55px_rgba(139,92,246,.28)] transition hover:brightness-110">
                Wybierz grę <Arrow />
              </a>

            </div>
          </div>

          <div id="dolacz" className="relative min-w-0 scroll-mt-20">
            <div className="absolute -inset-10 rounded-full bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-cyan-400/20 blur-3xl" />
            <GrasGreeter className="hidden lg:flex" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-[#0a0d1c]/92 p-5 shadow-[0_30px_100px_rgba(0,0,0,.55)] backdrop-blur-xl sm:p-7">
              <p className="text-xs font-black uppercase tracking-[.22em] text-cyan-300">Dołącz do ekipy</p>
              <h2 className="mt-1.5 text-2xl font-black tracking-[-.04em] sm:text-3xl">Masz kod pokoju?</h2>
              <form action={joinRoom} className="mt-4 flex gap-2">
                <label htmlFor="roomCode" className="sr-only">Kod pokoju</label>
                <input
                  id="roomCode"
                  name="roomCode"
                  maxLength={6}
                  required
                  autoComplete="off"
                  placeholder="KOD"
                  className="min-w-0 flex-1 rounded-2xl border border-white/12 bg-black/30 px-4 py-4 text-center text-2xl font-black uppercase tracking-[.3em] text-white outline-none transition placeholder:text-zinc-600 focus:border-violet-400/70 focus:ring-4 focus:ring-violet-500/10"
                />
                <button type="submit" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-4 text-base font-black transition hover:brightness-110">
                  Dołącz <Arrow />
                </button>
              </form>
              <InlineRoomError />
              <p className="mt-3 text-sm text-zinc-400">Kod dostaniesz od osoby, która założyła grę. Nie masz? Wybierz grę poniżej.</p>
            </div>
          </div>
        </section>

        <section id="gry" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-10 sm:px-8 lg:py-14">
          <div>
            <h2 className="text-4xl font-black tracking-[-.055em] sm:text-5xl">W co dzisiaj gramy?</h2>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-300">Każda gra ma swój klimat. Na karcie widzisz, ilu was trzeba, ile trwa i czy potrzebny jest telewizor.</p>
          </div>
          <div className="-mx-5 mt-6 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 pb-1 text-sm font-black text-zinc-300 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {([
              ["all", "Wszystkie"],
              ["duo", "💑 Na 2 osoby"],
              ["big", "🎉 Duża ekipa"],
              ["short", "⚡ Krótkie"],
              ["notv", "📱 Bez telewizora"],
              ["funny", "😂 Śmieszne"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                aria-pressed={category === value}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 transition ${
                  category === value
                    ? "border-violet-400/50 bg-violet-500/20 text-white"
                    : "border-white/10 bg-white/[.035] hover:bg-white/[.07]"
                }`}
              >
                {label}
              </button>
            ))}
            <select
              aria-label="Ile was jest?"
              value={playerCount}
              onChange={(event) => setPlayerCount(event.target.value)}
              className="shrink-0 rounded-full border border-white/10 bg-[#0b0d17] px-4 py-2.5 text-sm font-black text-zinc-300 outline-none focus:border-violet-400/50"
            >
              <option value="">👥 Ile was jest?</option>
              {Array.from({ length: 19 }, (_, i) => i + 2).map((n) => (
                <option key={n} value={n}>{n} {n < 5 ? "osoby" : "osób"}</option>
              ))}
            </select>
            {(category !== "all" || playerCount) && (
              <button type="button" onClick={() => { setCategory("all"); setPlayerCount(""); }} className="px-2 text-sm font-bold text-zinc-400 underline hover:text-white">
                Wyczyść
              </button>
            )}
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {catalogLoading ? (
              <p className="col-span-full rounded-2xl border border-white/10 bg-white/[.03] p-7 text-sm text-zinc-400">Ładowanie katalogu gier…</p>
            ) : catalogError && catalog.length === 0 ? (
              <div role="alert" className="col-span-full rounded-2xl border border-amber-400/20 bg-amber-400/5 p-7">
                <p className="font-bold text-amber-200">{catalogError}</p>
                <button type="button" onClick={() => window.location.reload()} className="mt-3 text-sm font-black text-white underline">Spróbuj ponownie</button>
              </div>
            ) : (
              sortedCatalog.map((game) => <FilteredGameCard key={game.slug} filters={filters} {...game} />)
            )}
            {!catalogLoading && catalog.length > 0 && sortedCatalog.every((g) => !matchesGame(g, filters)) && (
              <p className="col-span-full rounded-2xl border border-white/10 bg-white/[.03] p-6 text-base text-zinc-300">Żadna gra nie pasuje do tych filtrów. <button type="button" className="font-black text-violet-300 underline" onClick={() => { setCategory("all"); setPlayerCount(""); }}>Pokaż wszystkie</button></p>
            )}
          </div>
        </section>

        <section id="jak-to-dziala" className="mx-auto max-w-7xl scroll-mt-20 px-5 pb-14 sm:px-8">
          <h2 className="text-3xl font-black tracking-[-.045em] sm:text-4xl">Jak to działa?</h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["1", "Wybierz grę i załóż pokój", "Dostajesz kod pokoju. Jeśli gra potrzebuje wspólnej planszy, otwórz ją na telewizorze albo laptopie."],
              ["2", "Znajomi dołączają telefonem", "Wpisują kod na zagraj.fun albo skanują kod QR. Bez instalowania aplikacji i bez zakładania konta."],
              ["3", "Gracie razem", "Zasady pojawiają się przed startem. Prowadzić może jedna osoba albo Graś."],
            ].map(([step, title, copy]) => (
              <li key={step} className="rounded-2xl border border-white/8 bg-white/[.03] p-5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-violet-500/25 text-base font-black text-violet-100">{step}</span>
                <p className="mt-3 text-lg font-black text-white">{title}</p>
                <p className="mt-1.5 text-[15px] leading-6 text-zinc-300">{copy}</p>
              </li>
            ))}
          </ol>
        </section>

        <GrasSection />

        <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8" aria-labelledby="inspiracje-heading">
          <div className="rounded-[2rem] border border-violet-400/20 bg-violet-400/[.06] p-7 sm:p-10">
            <h2 id="inspiracje-heading" className="text-3xl font-black tracking-[-.045em]">Pomysły na wspólny wieczór</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-300">Gry na domówkę, quizy, teleturnieje i inspiracje na spotkania ze znajomymi.</p>
            <Link href="/inspiracje" className="mt-5 inline-flex rounded-xl border border-white/15 px-5 py-3 text-sm font-black transition hover:bg-white/10">Zobacz inspiracje <span aria-hidden="true" className="ml-2">→</span></Link>
          </div>
        </section>

        <footer className="border-t border-white/7 px-5 py-8 text-center text-sm text-zinc-400">
          <p><span className="font-black text-zinc-400">zaGRAj</span> · gry imprezowe · 2026</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-bold uppercase tracking-[.12em] text-zinc-300">
            <Link href="/inspiracje" className="transition hover:text-violet-300">Inspiracje</Link>
            <Link href="/gracz/gras" className="transition hover:text-violet-300">Pomoc</Link>
            <Link href="/privacy" className="transition hover:text-violet-300">Polityka prywatności</Link>
            <Link href="/terms" className="transition hover:text-violet-300">Regulamin</Link>
            <Link href="/contact" className="transition hover:text-violet-300">Kontakt</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
