"use client";

import WyslijWynik from "@/components/wyslij-wynik";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { useScreenAwake, useZhRoom } from "@/lib/use-zh-room";
import { ZH_ALPHABET, ZH_VOWELS, type ZhGameState } from "@/lib/zakrecone-haslo";
import { checkPlayerNames } from "@/lib/zakrecone-haslo-names.mjs";
import { ZH_ONE_PHONE_RULE, ZH_TV_RULES } from "@/lib/tv-games";
import { beforeFirstSpin, rankPlayers } from "@/lib/zakrecone-haslo-view";

// Serwer przyjmuje kolejny ruch 7,2 s po zakręceniu, więc przyciski wracają tuż po tym czasie.
const SPIN_HOLD_MS = 7300;
const NAMES_KEY = "zagraj_pilot_imiona";
const VOWEL_COST = 200;
const CONSONANTS = ZH_ALPHABET.filter((letter) => !ZH_VOWELS.has(letter));
const VOWELS = [...ZH_VOWELS];

const PRIMARY = "min-h-16 w-full cursor-pointer rounded-2xl bg-[#ffd23f] px-5 text-xl! font-black! text-[#170b36] disabled:cursor-default disabled:bg-[#3d2580] disabled:text-[#a08fd0]";
const SECONDARY = "min-h-16 w-full cursor-pointer rounded-2xl border-2 border-[#6a3be0] px-3 text-base! font-extrabold! leading-tight text-white disabled:cursor-default disabled:border-[#3d2580] disabled:text-[#a08fd0]";

type Send = (body: Record<string, unknown>) => Promise<boolean>;

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-[#170b36] text-white">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-5">{children}</div>
    </main>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Shell>
      <div className="my-auto">
        <h1 className="text-4xl font-black leading-none tracking-tighter">{title}</h1>
        <p className="mt-4 text-lg leading-7 text-[#d9ccff]">{children}</p>
      </div>
    </Shell>
  );
}

function PlayersForm({ tvCode, busy, error, send }: { tvCode: string; busy: boolean; error: string; send: Send }) {
  const [names, setNames] = useState(["", "", ""]);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(NAMES_KEY) ?? "null");
      if (Array.isArray(saved) && saved.length >= 3) setNames(saved.slice(0, 12).map(String));
    } catch {
      // Bez zapisanych imion prowadzący po prostu wpisze je ręcznie.
    }
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const checked = checkPlayerNames(names);
    if (!checked.ok) return setProblem(checked.error);
    setProblem("");
    try {
      window.localStorage.setItem(NAMES_KEY, JSON.stringify(checked.names));
    } catch {
      // Prywatna karta może blokować zapis. Gra działa bez niego.
    }
    await send({ action: "start", names: checked.names });
  }

  return (
    <Shell>
      {tvCode ? (
        <div className="mb-6 rounded-2xl bg-[#ffd23f] p-4 text-[#170b36]">
          <p className="font-bold leading-6">Na telewizorze otwórz <b className="font-black">zagraj.fun/tv</b>, wybierz „Mam kod gry” i wpisz:</p>
          <p className="mt-1 text-5xl font-black tracking-[.14em]">{tvCode}</p>
        </div>
      ) : <p className="font-bold text-[#ffd23f]">Telefon połączony</p>}
      <h1 className="mt-1 text-4xl font-black leading-none tracking-tighter">Kto dziś gra?</h1>
      <p className="mt-3 leading-6 text-[#d9ccff]">Wpisz imiona w kolejności, w jakiej siedzicie. Siebie też, bo prowadzący gra razem ze wszystkimi. Reszta nie potrzebuje telefonów.</p>

      <form onSubmit={submit} className="mt-6 flex flex-1 flex-col">
        <ol className="space-y-2.5">
          {names.map((name, index) => (
            <li key={index} className="flex items-center gap-2">
              <input
                value={name}
                onChange={(event) => setNames(names.map((item, position) => (position === index ? event.target.value : item)))}
                maxLength={20}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="next"
                aria-label={`Gracz ${index + 1}`}
                placeholder={index === 0 ? "Ty (prowadzący)" : `Gracz ${index + 1}`}
                className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-[#5b3fa8] bg-[#2f1a66] px-4 text-lg! font-bold! text-white outline-none placeholder:text-[#a08fd0] focus:border-[#ffd23f]"
              />
              {names.length > 3 && (
                <button
                  type="button"
                  aria-label={`Usuń gracza ${index + 1}`}
                  onClick={() => setNames(names.filter((_, position) => position !== index))}
                  className="h-14 w-12 shrink-0 cursor-pointer rounded-2xl text-2xl! text-[#d9ccff]"
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ol>
        {names.length < 12 && (
          <button type="button" onClick={() => setNames([...names, ""])} className="mt-3 min-h-12 cursor-pointer self-start text-lg! font-extrabold! text-[#ffd23f]">
            + Dodaj osobę
          </button>
        )}
        <div className="mt-auto pt-6">
          {(problem || error) && <p role="alert" className="mb-3 font-bold text-[#ff9d9d]">{problem || error}</p>}
          <button type="submit" disabled={busy} className={PRIMARY}>{busy ? "Uruchamiamy…" : "Zaczynamy"}</button>
          <p className="mt-3 text-center text-sm text-[#d9ccff]">Od 3 do 12 osób</p>
        </div>
      </form>
    </Shell>
  );
}

// Wybór litery i jej zatwierdzenie to dwa kroki: przypadkowe dotknięcie nie kosztuje nikogo kolejki.
function LetterPicker({ letters, used, busy, onPick }: { letters: readonly string[]; used: string[]; busy: boolean; onPick: (letter: string) => void }) {
  const [picked, setPicked] = useState("");
  return (
    <>
      <div className="grid grid-cols-6 gap-2">
        {letters.map((letter) => (
          <button
            key={letter}
            type="button"
            disabled={busy || used.includes(letter)}
            aria-pressed={picked === letter}
            onClick={() => setPicked(letter)}
            className={`min-h-13 cursor-pointer rounded-xl text-xl! font-black! disabled:cursor-default disabled:bg-transparent disabled:text-[#5b4a86] disabled:line-through ${picked === letter ? "bg-white text-[#170b36]" : "bg-[#2f1a66] text-white"}`}
          >
            {letter}
          </button>
        ))}
      </div>
      <button type="button" disabled={busy || !picked} onClick={() => onPick(picked)} className={`${PRIMARY} mt-4`}>
        {picked ? `Zatwierdź ${picked}` : "Wybierz literę"}
      </button>
    </>
  );
}

function SolveForm({ busy, onSolve }: { busy: boolean; onSolve: (guess: string) => void }) {
  const [guess, setGuess] = useState("");
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (guess.trim()) onSolve(guess.trim()); }}>
      <input
        value={guess}
        onChange={(event) => setGuess(event.target.value)}
        maxLength={120}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="send"
        aria-label="Całe hasło"
        placeholder="Wpisz całe hasło"
        className="min-h-16 w-full rounded-2xl border-2 border-[#5b3fa8] bg-[#2f1a66] px-4 text-xl! font-bold! text-white outline-none placeholder:text-[#a08fd0] focus:border-[#ffd23f]"
      />
      <button type="submit" disabled={busy || !guess.trim()} className={`${PRIMARY} mt-4`}>Sprawdź hasło</button>
    </form>
  );
}

function Turn({ game, busy, send }: { game: ZhGameState; busy: boolean; send: Send }) {
  const [panel, setPanel] = useState<"main" | "vowel" | "solve">("main");
  const active = game.players.find((player) => player.id === game.activePlayerId);
  if (!active) return null;

  const act = (body: Record<string, unknown>) => {
    void send({ ...body, playerId: active.id }).then((ok) => { if (ok) setPanel("main"); });
  };
  const canSpin = CONSONANTS.some((letter) => !game.usedLetters.includes(letter));
  const canBuy = active.roundScore >= VOWEL_COST && VOWELS.some((letter) => !game.usedLetters.includes(letter));

  if (panel !== "main") {
    return (
      <>
        <p className="mb-4 text-lg font-extrabold">
          {panel === "vowel" ? `Samogłoska za ${VOWEL_COST} pkt` : `${active.displayName} zgaduje hasło`}
        </p>
        {panel === "vowel"
          ? <LetterPicker letters={VOWELS} used={game.usedLetters} busy={busy} onPick={(letter) => act({ action: "vowel", letter })} />
          : <SolveForm busy={busy} onSolve={(guess) => act({ action: "solve", guess })} />}
        <button type="button" onClick={() => setPanel("main")} className="mt-3 min-h-12 w-full cursor-pointer font-bold! text-[#d9ccff]">Wróć</button>
      </>
    );
  }

  if (game.mode === "choose_letter") {
    return (
      <>
        <p className="mb-4 text-lg font-extrabold">Na kole {game.wheel?.label}. Jaką spółgłoskę mówi {active.displayName}?</p>
        <LetterPicker letters={CONSONANTS} used={game.usedLetters} busy={busy} onPick={(letter) => act({ action: "letter", letter })} />
        <button type="button" disabled={busy} onClick={() => setPanel("solve")} className={`${SECONDARY} mt-3`}>Zgaduję całe hasło</button>
      </>
    );
  }

  return (
    <>
      <button type="button" disabled={busy || !canSpin} onClick={() => act({ action: "spin" })} className={`${PRIMARY} min-h-28 text-3xl!`}>
        {canSpin ? "Zakręć kołem" : "Zostały same samogłoski"}
      </button>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" disabled={busy || !canBuy} onClick={() => setPanel("vowel")} className={SECONDARY}>
          Kup samogłoskę<small className="mt-0.5 block font-semibold">{VOWEL_COST} pkt</small>
        </button>
        <button type="button" disabled={busy} onClick={() => setPanel("solve")} className={SECONDARY}>
          Zgaduję hasło<small className="mt-0.5 block font-semibold">+1000 pkt</small>
        </button>
      </div>
    </>
  );
}

function RulesList({ embedded = false }: { embedded?: boolean }) {
  const first = embedded ? ZH_ONE_PHONE_RULE.replace("na telefonie", "na komputerze") : ZH_ONE_PHONE_RULE;
  return (
    <>
      <ol className="mt-4 list-decimal space-y-3 pl-6 text-lg leading-7 marker:font-black marker:text-[#ffd23f]">
        {[first, ...ZH_TV_RULES.steps].map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p className="mt-4 text-lg font-bold leading-7 text-[#ffd23f]">{ZH_TV_RULES.win}</p>
    </>
  );
}

function Scores({ game }: { game: ZhGameState }) {
  return (
    <ol className="divide-y divide-[#3d2580]">
      {rankPlayers(game).map((player) => (
        <li key={player.id} className="flex items-center gap-3 py-2.5 text-lg">
          <span className="w-6 text-[#d9ccff]">{player.place}</span>
          <span className="min-w-0 flex-1 truncate font-bold">{player.displayName}</span>
          <strong className="font-black">{player.score}</strong>
        </li>
      ))}
    </ol>
  );
}

function Game({ game, spinning, spinner, busy, error, send, embedded = false }: { game: ZhGameState; spinning: boolean; spinner: string; busy: boolean; error: string; send: Send; embedded?: boolean }) {
  const active = game.players.find((player) => player.id === game.activePlayerId);
  const winner = game.players.find((player) => player.id === game.roundWinnerId);

  if (game.mode === "game_over") {
    const topScore = Math.max(0, ...game.players.map((player) => player.totalScore + player.roundScore));
    return (
      <Shell>
        <p className="font-bold text-[#ffd23f]">Koniec gry</p>
        <h1 className="mt-1 text-4xl font-black leading-none tracking-tighter">Wyniki</h1>
        <div className="mt-6"><Scores game={game} /></div>
        {game.players.length > 0 && (
          <WyslijWynik
            game="zakrecone-haslo"
            gameTitle="Zakręcone Hasło"
            label="Najlepszy wynik w ekipie"
            score={String(topScore)}
            headline="Koło zakręcone, hasła odgadnięte."
            text={`Nasz najlepszy wynik w Zakręconym Haśle to ${topScore} pkt. Przebijecie?`}
            path="/gry/zakrecone-haslo"
            background="#c4b5fd"
            challenge="A Wy ile zdobędziecie?"
          />
        )}
        <p className="mt-8 rounded-2xl bg-[#2f1a66] p-5 text-lg font-bold leading-7">{embedded
          ? "Gracie jeszcze raz? Kliknij „Zagraj jeszcze raz” na planszy obok. Imiona będą już wpisane."
          : "Gracie jeszcze raz? Zeskanuj nowy kod QR z telewizora. Imiona będą już wpisane. Nie ma kodu? Kliknij na telewizorze „Nowa gra”."}</p>
      </Shell>
    );
  }

  if (active && !spinning && beforeFirstSpin(game)) {
    return (
      <Shell>
        <h1 className="mt-2 text-4xl font-black leading-none tracking-tighter">Przeczytaj zasady na głos</h1>
        <p className="mt-4 text-lg leading-7 text-[#d9ccff]">{embedded ? "Są teraz na planszy obok. Możesz też czytać stąd:" : "Są teraz na telewizorze. Możesz też czytać stąd:"}</p>
        <RulesList embedded={embedded} />
        <div className="mt-auto pt-6">
          {error && <p role="alert" className="mb-3 font-bold text-[#ff9d9d]">{error}</p>}
          <p className="mb-3 text-lg font-bold">Zaczyna {active.displayName}.</p>
          <button type="button" disabled={busy} onClick={() => void send({ action: "spin", playerId: active.id })} className={`${PRIMARY} min-h-20`}>
            Przeczytane, kręcimy kołem
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <header className="flex justify-between gap-3 font-bold text-[#d9ccff]">
        <span>Runda {game.roundNumber} z {game.puzzleCount}</span>
        <span>{game.category}</span>
      </header>
      <p className="mt-3 rounded-2xl bg-[#2f1a66] px-4 py-4 text-center text-2xl font-black leading-9 tracking-[.12em] [overflow-wrap:anywhere]">
        {game.phrase.replace(/□/g, "_")}
      </p>

      {game.mode === "round_over" ? (
        <section className="mt-6">
          <h1 className="text-4xl font-black leading-none tracking-tighter">{winner?.displayName} wygrywa rundę!</h1>
          <button type="button" disabled={busy} onClick={() => void send({ action: "next" })} className={`${PRIMARY} mt-6 min-h-20`}>
            {game.roundNumber >= game.puzzleCount ? "Pokaż wyniki" : "Następne hasło"}
          </button>
        </section>
      ) : (
        <>
          <section className="my-6 flex items-end justify-between gap-3" aria-live="polite">
            <div className="min-w-0">
              <p className="font-bold text-[#ffd23f]">Teraz gra</p>
              <h1 className="truncate pb-1 text-4xl font-black leading-tight tracking-tighter">{spinning ? spinner : active?.displayName}</h1>
            </div>
            {active && !spinning && (
              <p className="shrink-0 text-right text-sm leading-5 text-[#d9ccff]">
                w tej rundzie <b className="block text-xl text-white">{active.roundScore} pkt</b>
              </p>
            )}
          </section>
          {spinning ? (
            <p className="rounded-2xl bg-[#2f1a66] px-5 py-12 text-center text-2xl font-black">Koło się kręci. {embedded ? "Patrzcie na planszę!" : "Patrzcie na telewizor!"}</p>
          ) : (
            <Turn key={`${game.roundNumber}-${game.activePlayerId}-${game.mode}`} game={game} busy={busy} send={send} />
          )}
        </>
      )}

      {error && <p role="alert" className="mt-4 font-bold text-[#ff9d9d]">{error}</p>}

      <details className="mt-auto pt-8">
        <summary className="cursor-pointer py-2 font-bold text-[#d9ccff]">Punkty wszystkich</summary>
        <Scores game={game} />
      </details>
      <details>
        <summary className="cursor-pointer py-2 font-bold text-[#d9ccff]">Zasady gry</summary>
        <RulesList embedded={embedded} />
      </details>
    </Shell>
  );
}

export default function PilotClient({ code, showCode, embedded = false }: { code: string; showCode: boolean; embedded?: boolean }) {
  const [paired, setPaired] = useState(false);
  const [pairError, setPairError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const room = useZhRoom(`/api/pilot/${code}`, 2500, SPIN_HOLD_MS, paired);
  const { load } = room;
  useScreenAwake();

  useEffect(() => {
    const key = window.location.hash.slice(1);
    // Po odświeżeniu strony klucz jest już w ciasteczku.
    if (!key) return setPaired(true);
    let cancelled = false;
    void fetch(`/api/pilot/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "pair", key }),
    })
      .then(async (response) => {
        if (cancelled) return;
        const result = await response.json();
        if (!response.ok) return setPairError(result.error ?? "Nie udało się połączyć.");
        // Pozostałe gry prowadzi się ze zwykłego pokoju. Telefon wchodzi do niego jako prowadzący.
        if (result.gameSlug !== "zakrecone-haslo") return window.location.replace(`/pokoj/${code}`);
        window.history.replaceState(null, "", window.location.pathname);
        setPaired(true);
      })
      .catch(() => { if (!cancelled) setPairError("Brak połączenia. Sprawdź internet i zeskanuj kod jeszcze raz."); });
    return () => { cancelled = true; };
  }, [code]);

  const send: Send = async (body) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/pilot/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) setError(result.error ?? "Coś poszło nie tak.");
      await load();
      return response.ok;
    } catch {
      setError("Brak połączenia. Spróbuj jeszcze raz.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (pairError) return <Notice title="Nie udało się połączyć">{pairError}</Notice>;
  if (room.status === "unpaired") return <Notice title="Zeskanuj kod QR">Otwórz aparat i skieruj go na kod widoczny na telewizorze.</Notice>;
  if (room.status === "gone") return <Notice title="Ta gra już wygasła">Otwórz na telewizorze zagraj.fun/tv i zeskanuj nowy kod.</Notice>;
  if (room.status === "loading") return <Notice title="Łączymy telefon…">To potrwa chwilę.</Notice>;
  if (!room.game || !room.latest) return <PlayersForm tvCode={showCode ? code : ""} busy={busy} error={error} send={send} />;

  return (
    <Game
      game={room.game}
      spinning={room.spinning}
      spinner={room.latest.lastEvent?.playerName ?? ""}
      busy={busy}
      error={error || (room.offline ? "Brak połączenia. Próbujemy ponownie…" : "")}
      send={send}
      embedded={embedded}
    />
  );
}
