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
type CategoryFilter = "all" | "funny" | "strategic" | "team" | "long";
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

function GameCard(props: GameCardProps & { owned?: boolean }) {
  const accent = accentMap[props.accent];
  const statusLabel =
    props.status === "hit" ? "Dostępna" : props.status === "new" ? "Nowość" : "Wkrótce";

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
        <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-black uppercase tracking-[.16em] text-white backdrop-blur-md">
          {statusLabel}
        </span>
        {props.owned !== undefined && props.href && <span className="absolute right-4 top-4 rounded-full bg-black/80 px-3 py-1 text-xs font-bold text-white">{props.owned ? "✓ Odblokowana" : "🔒 Do odblokowania"}</span>}
      </div>

      <div className="p-5">
        <p className={`text-[11px] font-black uppercase tracking-[.24em] ${accent.label}`}>{props.eyebrow}</p>
        <h3 className="mt-2 text-2xl font-black tracking-[-.04em] text-white">{props.title}</h3>
        <p className="mt-2 min-h-12 text-sm leading-6 text-zinc-400">{props.description}</p>

        <div className="mt-4 flex flex-wrap gap-4 text-xs font-bold text-zinc-300">
          <span className="inline-flex items-center gap-1.5"><UsersIcon />{props.players}</span>
          <span className="inline-flex items-center gap-1.5"><ClockIcon />{props.time}</span>
          {SCREEN_NEEDS[props.slug] && (
            <span className={"inline-flex items-center gap-1.5 " + (SCREEN_NEEDS[props.slug].strong ? "text-amber-200" : "text-zinc-300")}>
              {SCREEN_NEEDS[props.slug].text}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {props.tags.map((tag) => (
            <span key={tag} className="rounded-full border border-white/10 bg-white/[.035] px-2.5 py-1 text-[11px] font-bold text-zinc-400">
              {tag}
            </span>
          ))}
        </div>

        {props.href ? (
          <span className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-4 py-3 text-sm font-black transition group-hover:brightness-110 ${accent.button}`}>
            {props.owned === false ? "Gra do odblokowania" : props.external ? "Uruchom grę" : "Zobacz grę"} <Arrow />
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

  if (props.owned === false) {
    return <article className={className}>{content}<Link href={`/profil/polecenia?gra=${encodeURIComponent(props.slug)}`} className="mx-5 mb-5 block rounded-xl border border-violet-400/40 p-3 text-center text-sm font-bold text-violet-200">Odblokuj grę</Link><Link href={props.href} className="mx-5 mb-5 block text-center text-xs text-zinc-300">Zobacz grę</Link></article>;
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

  if (filters.category === "long") {
    return game.minTime >= 60;
  }

  if (filters.category !== "all" && !game.categories.includes(filters.category)) {
    return false;
  }

  return true;
}

function FilteredGameCard({
  filters,
  ...props
}: GameCardProps & { filters: GameFilterState; owned?: boolean }) {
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
  const [ownedGames,setOwnedGames] = useState<Record<string,boolean>>({});
  const [referralKeys,setReferralKeys] = useState<number|null>(null);
  const [startersFree,setStartersFree] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const auth = createPartyPlayAuthClient();
    let generation=0;
    async function refresh(token?:string) {
      const current=++generation;
      setOwnedGames({});
      setReferralKeys(null);
      setStartersFree(0);
      if(!token) return;
      try {
        const response=await fetch("/api/account/referrals",{headers:{Authorization:`Bearer ${token}`},cache:"no-store",signal:controller.signal});
        if(!response.ok) return;
        const data=await response.json();
        if(current!==generation || controller.signal.aborted) return;
        if(data.enabled && Number.isInteger(data.keys) && data.keys>=0) setReferralKeys(data.keys);
        if(data.enabled && Number.isInteger(data.starters_free)) setStartersFree(data.starters_free);
        if(data.enabled && Array.isArray(data.games) && !controller.signal.aborted) setOwnedGames(Object.fromEntries(data.games.filter((g:{slug?:unknown;owned?:unknown})=>typeof g.slug==="string" && typeof g.owned==="boolean").map((g:{slug:string;owned:boolean})=>[g.slug,g.owned])));
      } catch { /* Catalog remains usable. */ }
    }
    const {data:{subscription}}=auth.auth.onAuthStateChange((_event,session)=>{void refresh(session?.access_token);});
    return ()=>{controller.abort();subscription.unsubscribe();};
  },[]);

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

  const goToGames = () => {
    document.getElementById("gry")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
              <a href="#wybierz" className="transition hover:text-white">Znajdź grę</a>
              <Link href="/inspiracje" className="transition hover:text-white">Inspiracje</Link>
              <Link href="/zagadka" className="text-orange-200 transition hover:text-white">🔥 {DAILY_NAME}</Link>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <a href="#dolacz" className="whitespace-nowrap rounded-xl border border-white/12 bg-white/[.04] px-2.5 py-2 text-xs font-black sm:px-4 sm:py-2.5 text-zinc-200 transition hover:bg-white/[.08]">
                <span className="sm:hidden">Kod</span><span className="hidden sm:inline">Mam kod</span>
              </a>
              <AccountMenu />
              <MobileMenu links={[{ href: "#gry", label: "Gry" }, { href: "#jak-to-dziala", label: "Jak to działa" }, { href: "#wybierz", label: "Znajdź grę" }, { href: "/inspiracje", label: "Inspiracje" }, { href: "/zagadka", label: `🔥 ${DAILY_NAME}`, accent: true }]} hideFrom="xl:hidden" />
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

        <section id="top" className="mx-auto grid max-w-7xl gap-10 px-5 pb-14 pt-14 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:pb-20 lg:pt-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/8 px-3 py-2 text-[11px] font-black uppercase tracking-[.22em] text-violet-200">
              <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_14px_#67e8f9]" />
              Gry na wspólny wieczór
            </div>

            <GrasGreeter className="mt-6 flex lg:hidden" size={88} />
            <h1 className="mt-4 lg:mt-6 max-w-3xl text-5xl font-black leading-[.93] tracking-[-.065em] text-white sm:text-6xl lg:text-7xl">
              Gry imprezowe, które <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">odpalasz</span> w przeglądarce.
            </h1>

            <p className="mt-6 max-w-2xl text-lg font-medium leading-8 text-zinc-400 sm:text-xl">
              Każda gra podpowiada, czego potrzebujecie, czasem wystarczą telefony, czasem przyda się wspólny ekran albo prowadzący. Bez instalowania aplikacji.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#gry" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-6 py-4 text-sm font-black shadow-[0_18px_55px_rgba(139,92,246,.28)] transition hover:brightness-110">
                Wybierz grę <Arrow />
              </a>
              <a href="#dolacz" className="inline-flex items-center justify-center rounded-2xl border border-white/14 bg-white/[.045] px-6 py-4 text-sm font-black text-zinc-200 backdrop-blur-md transition hover:bg-white/[.08]">
                Dołącz kodem
              </a>
            </div>

            <div id="jak-to-dziala" className="mt-10 grid gap-3 sm:grid-cols-3">
              {[
                ["01", "Wybierz grę", "Dopasuj ją do ekipy i czasu."],
                ["02", "Znajomi dołączają", "Telefonem, bez instalowania aplikacji."],
                ["03", "Wiecie, jak grać", "Przed startem zobaczycie role, urządzenia i zasady."],
              ].map(([step, title, copy]) => (
                <div key={step} className="rounded-2xl border border-white/8 bg-white/[.025] p-4">
                  <p className="text-[11px] font-black tracking-[.24em] text-violet-300">{step}</p>
                  <p className="mt-2 text-sm font-black text-white">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">{copy}</p>
                </div>
              ))}
            </div>
            <dl className="mt-4 grid gap-2 text-xs leading-5 text-zinc-400 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/8 bg-white/[.02] p-3">
                <dt className="font-black text-zinc-200">🎤 Prowadzący</dt>
                <dd>Osoba, która nie gra, tylko steruje teleturniejem ze swojego telefonu lub laptopa. W części gier zamiast niej prowadzi Graś.</dd>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[.02] p-3">
                <dt className="font-black text-zinc-200">📺 Ekran główny</dt>
                <dd>TV albo laptop, na którym wszyscy widzą pytania i wyniki. Wystarczy otworzyć na nim link z gry.</dd>
              </div>
            </dl>
          </div>

          <div id="dolacz" className="relative">
            <div className="absolute -inset-10 rounded-full bg-gradient-to-br from-violet-500/20 via-fuchsia-500/10 to-cyan-400/20 blur-3xl" />
            <GrasGreeter className="hidden lg:flex" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-[#0a0d1c]/92 p-5 shadow-[0_30px_100px_rgba(0,0,0,.55)] backdrop-blur-xl sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[.25em] text-cyan-300">Dołącz do ekipy</p>
                  <h2 className="mt-2 text-3xl font-black tracking-[-.05em]">Masz kod pokoju?</h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-500">Wpisz kod z zaproszenia, platforma sama odnajdzie właściwą grę.</p>
                </div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-fuchsia-400/20 bg-fuchsia-400/10 text-2xl">✦</span>
              </div>

              <form action={joinRoom} className="mt-6">
                <label htmlFor="roomCode" className="sr-only">Kod pokoju</label>
                <input
                  id="roomCode"
                  name="roomCode"
                  maxLength={6}
                  required
                  autoComplete="off"
                  placeholder="KOD"
                  className="w-full rounded-2xl border border-white/12 bg-black/30 px-5 py-5 text-center text-3xl font-black uppercase tracking-[.38em] text-white outline-none transition placeholder:text-zinc-700 focus:border-violet-400/70 focus:ring-4 focus:ring-violet-500/10"
                />
                <button type="submit" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-4 text-sm font-black transition hover:brightness-110">
                  Dołącz do gry <Arrow />
                </button>
                <InlineRoomError />
              </form>

              <div className="mt-6 border-t border-white/8 pt-5">
                <p className="text-xs font-bold text-zinc-500">Nie masz kodu? Wybierz grę poniżej i utwórz własny pokój.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="wybierz" className="border-y border-white/7 bg-white/[.018]">
          <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
            <div className="grid gap-4 lg:grid-cols-[.55fr_1fr_1fr_1.35fr_auto] lg:items-center">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[.22em] text-fuchsia-300">Nie wiesz?</p>
                <p className="mt-1 text-sm font-black">Znajdź klimat</p>
              </div>

              <select
                aria-label="Liczba graczy"
                value={playerCount}
                onChange={(event) => setPlayerCount(event.target.value)}
                className="rounded-xl border border-white/10 bg-[#080a14] px-4 py-3 text-xs font-bold text-zinc-300 outline-none transition focus:border-violet-400/50"
              >
                <option value="">Ile Was jest?</option>
                <option value="2">2 osoby</option>
                <option value="3">3 osoby</option>
                <option value="4">4 osoby</option>
                <option value="5">5 osób</option>
                <option value="6">6 osób</option>
                <option value="7">7 osób</option>
                <option value="8">8 osób</option>
                <option value="9">9 osób</option>
                <option value="10">10 osób</option>
                <option value="11">11 osób</option>
                <option value="12">12 osób</option>
                <option value="13">13 osób</option>
                <option value="14">14 osób</option>
                <option value="15">15 osób</option>
                <option value="16">16 osób</option>
                <option value="17">17 osób</option>
                <option value="18">18 osób</option>
                <option value="19">19 osób</option>
                <option value="20">20 osób</option>
              </select>

              <select
                aria-label="Dostępny czas"
                value={maxTime}
                onChange={(event) => setMaxTime(event.target.value)}
                className="rounded-xl border border-white/10 bg-[#080a14] px-4 py-3 text-xs font-bold text-zinc-300 outline-none transition focus:border-violet-400/50"
              >
                <option value="">Ile macie czasu?</option>
                <option value="30">Do 30 min</option>
                <option value="45">Do 45 min</option>
                <option value="60">Do 60 min</option>
                <option value="90">Do 90 min</option>
              </select>

              <select
                aria-label="Klimat gry"
                value={mood}
                onChange={(event) => setMood(event.target.value as MoodFilter | "")}
                className="rounded-xl border border-white/10 bg-[#080a14] px-4 py-3 text-xs font-bold text-zinc-300 outline-none transition focus:border-violet-400/50"
              >
                <option value="">Jaki klimat?</option>
                <option value="laugh">Chcemy się pośmiać</option>
                <option value="think">Chcemy pogłówkować</option>
                <option value="compete">Chcemy rywalizacji</option>
                <option value="cooperate">Chcemy współpracować</option>
              </select>

              <button
                type="button"
                onClick={goToGames}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-5 py-3 text-xs font-black transition hover:brightness-110"
              >
                Pokaż gry <Arrow />
              </button>
            </div>

            {(playerCount || maxTime || mood) && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setPlayerCount("");
                    setMaxTime("");
                    setMood("");
                  }}
                  className="text-[11px] font-black uppercase tracking-[.14em] text-zinc-500 transition hover:text-white"
                >
                  Wyczyść dobór
                </button>
              </div>
            )}
          </div>
        </section>

        <section id="gry" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[.28em] text-violet-300">Biblioteka</p>
              <h2 className="mt-2 text-4xl font-black tracking-[-.055em] sm:text-5xl">W co dzisiaj gramy?</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-500">Każdy tytuł ma własny świat, tempo i rodzaj emocji.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-black text-zinc-400">
              {([
                ["all", "Wszystkie"],
                ["funny", "Śmieszne"],
                ["strategic", "Strategiczne"],
                ["team", "Drużynowe"],
                ["long", "60+ min"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  className={`rounded-full border px-3 py-2 transition ${
                    category === value
                      ? "border-violet-400/35 bg-violet-400/10 text-violet-200"
                      : "border-white/10 bg-white/[.025] hover:bg-white/[.06]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {referralKeys !== null && <div className="mt-6 rounded-2xl border border-violet-400/25 bg-violet-400/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div><p className="text-lg font-black text-white">Twoje gry: {Object.values(ownedGames).filter(Boolean).length}/{Object.keys(ownedGames).length}</p><p className="text-sm text-zinc-300">{startersFree > 0 ? `Możesz jeszcze wybrać za darmo: ${startersFree}. W wybrane gry grasz bez limitu.` : `Klucze do wykorzystania: ${referralKeys}. Zaproś znajomych i odblokuj więcej gier.`}</p></div>
            <Link href="/profil/polecenia" className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-black text-white">{startersFree > 0 ? "Wybierz gry" : "Zaproś i odblokuj"}</Link>
          </div>}
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {catalogLoading ? (
              <p className="col-span-full rounded-2xl border border-white/10 bg-white/[.03] p-7 text-sm text-zinc-400">Ładowanie katalogu gier…</p>
            ) : catalogError && catalog.length === 0 ? (
              <div role="alert" className="col-span-full rounded-2xl border border-amber-400/20 bg-amber-400/5 p-7">
                <p className="font-bold text-amber-200">{catalogError}</p>
                <button type="button" onClick={() => window.location.reload()} className="mt-3 text-sm font-black text-white underline">Spróbuj ponownie</button>
              </div>
            ) : (
              catalog.map((game) => <FilteredGameCard key={game.slug} filters={filters} {...game} owned={ownedGames[game.slug] || startersFree === 0 ? ownedGames[game.slug] : undefined} />)
            )}
          </div>
        </section>

        <GrasSection />

        <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(110deg,rgba(124,58,237,.18),rgba(236,72,153,.12),rgba(14,165,233,.14))] p-7 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[.25em] text-cyan-200">Zasada platformy</p>
                <h2 className="mt-3 text-3xl font-black tracking-[-.045em] sm:text-4xl">Mniej patrzenia w telefon. Więcej grania ze sobą.</h2>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-zinc-400">
                  Telefon jest kontrolerem, sekretną kartą i miejscem odpowiedzi. Najważniejsze rzeczy dzieją się między ludźmi.
                </p>
              </div>
              <a href="#gry" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[.07] px-6 py-4 text-sm font-black backdrop-blur-md transition hover:bg-white/[.12]">
                Wybierz grę <Arrow />
              </a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8" aria-labelledby="inspiracje-heading">
          <div className="rounded-[2rem] border border-violet-400/20 bg-violet-400/[.06] p-7 sm:p-10">
            <h2 id="inspiracje-heading" className="text-3xl font-black tracking-[-.045em]">Pomysły na wspólny wieczór</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-400">Gry na domówkę, quizy, teleturnieje i inspiracje na spotkania ze znajomymi.</p>
            <Link href="/inspiracje" className="mt-5 inline-flex rounded-xl border border-white/15 px-5 py-3 text-sm font-black transition hover:bg-white/10">Zobacz inspiracje <span aria-hidden="true" className="ml-2">→</span></Link>
          </div>
        </section>

        <footer className="border-t border-white/7 px-5 py-8 text-center text-xs text-zinc-600">
          <p><span className="font-black text-zinc-400">zaGRAj</span> · gry imprezowe · 2026</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-bold uppercase tracking-[.12em]">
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
