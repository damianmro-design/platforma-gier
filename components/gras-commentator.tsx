"use client";

import { useEffect, useState } from "react";
import { Gras, type GrasMood } from "@/components/gras";

// Graś jako komentator w grach, które nie potrzebują prowadzącego: po każdej zmianie etapu
// na chwilę mówi, co się dzieje, a potem zwija się do małej ikonki. Dotknięcie rozwija dymek.

type Line = { text: string; mood?: GrasMood };

const LINES: Record<string, Record<string, Line>> = {
  szyfr: {
    tutorial: { text: "Każdy widzi coś innego. Przeczytajcie instrukcję i opowiedzcie sobie, co macie na ekranach.", mood: "happy" },
    playing: { text: "Rozmawiajcie! Opisujcie, co widzicie, i łączcie tropy w jeden kod.", mood: "idle" },
    final: { text: "Ostatni kod! Czas ucieka, nie poddawajcie się.", mood: "tense" },
    finished: { text: "Szyfr złamany! Brawo, agenci!", mood: "happy" },
    failed: { text: "Tym razem się nie udało. Spróbujecie jeszcze raz?", mood: "sad" },
  },
  "va-banque": {
    intro: { text: "Witajcie w Licytacji! Wiedza to dopiero połowa gry.", mood: "happy" },
    category: { text: "Nowa kategoria. Ile jesteście gotowi postawić?", mood: "idle" },
    bidding: { text: "Licytujcie! Najwyższa oferta przejmuje pytanie.", mood: "tense" },
    bid_reveal: { text: "Oto oferty! Kto zaryzykował najwięcej?", mood: "tense" },
    tie_bid: { text: "Remis! Czas na dogrywkę licytacji.", mood: "tense" },
    tie_reveal: { text: "Dogrywka rozstrzygnięta!", mood: "happy" },
    question: { text: "Pytanie! Odpowiada zwycięzca licytacji.", mood: "tense" },
    main_result: { text: "Sprawdźmy, czy to była dobra odpowiedź…", mood: "tense" },
    takeover_open: { text: "Szansa na przejęcie! Kto zaryzykuje?", mood: "tense" },
    takeover_question: { text: "Przejęcie! Teraz albo nigdy.", mood: "tense" },
    takeover_result: { text: "Przejęcie rozstrzygnięte.", mood: "idle" },
    round_result: { text: "Koniec rundy. Spójrzcie na wyniki!", mood: "happy" },
    final_category: { text: "Wielki finał! Oto kategoria ostatniej licytacji.", mood: "tense" },
    final_bidding: { text: "Postawcie wszystko… albo bezpiecznie.", mood: "tense" },
    final_question: { text: "Ostatnie pytanie gry!", mood: "tense" },
    final_reveal: { text: "Werdykt! Kto wygrywa Licytację?", mood: "tense" },
    finished: { text: "Koniec gry! Brawo dla zwycięzcy!", mood: "happy" },
  },
  "zakrecone-haslo": {
    await_spin: { text: "Kręć kołem! Zobaczymy, ile jest warta litera.", mood: "happy" },
    choose_letter: { text: "Wybierz literę albo spróbuj odgadnąć całe hasło.", mood: "idle" },
    round_over: { text: "Hasło odgadnięte! Za chwilę następna runda.", mood: "happy" },
    game_over: { text: "Koniec gry! Kto zebrał najwięcej punktów?", mood: "happy" },
  },
  "tylko-my": {
    question: { text: "Odpowiedz szczerze… i przewiduj, co wybierze druga osoba.", mood: "idle" },
    revealed: { text: "Zgodność? Zobaczcie, czy myślicie tak samo!", mood: "tense" },
    finished: { text: "Koniec! Sprawdźcie, jak dobrze się znacie.", mood: "happy" },
  },
};

export function GrasCommentator({
  game,
  phase,
  large = false,
}: {
  game: string;
  phase: string | null | undefined;
  /** Większy Graś na wspólnym ekranie (TV, laptop). */
  large?: boolean;
}) {
  const line = phase ? LINES[game]?.[phase] : undefined;
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (!line) return;
    setOpen(true);
    const timer = window.setTimeout(() => setOpen(false), 4000);
    return () => window.clearTimeout(timer);
  }, [phase, line]);

  if (!line) return null;
  // Zwinięty Graś jest mały, żeby nie zasłaniać przycisków gry.
  const size = open ? (large ? 96 : 56) : large ? 64 : 40;

  return (
    <div
      className="pointer-events-none fixed z-40 flex items-end gap-2"
      style={{ left: large ? "max(12px, env(safe-area-inset-left))" : "72px", bottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Zwiń podpowiedź Grasia" : "Pokaż podpowiedź Grasia"}
        className={`pointer-events-auto rounded-full transition ${open ? "" : "opacity-80"}`}
      >
        <Gras game={game} mood={line.mood ?? "idle"} size={size} />
      </button>
      {open && (
        <div
          role="status"
          className={`pointer-events-auto mb-3 max-w-[min(18rem,calc(100vw-13rem))] rounded-2xl bg-white px-4 py-3 font-bold leading-snug text-slate-900 shadow-[0_12px_30px_rgba(0,0,0,.35)] ${large ? "text-lg" : "text-sm"}`}
        >
          {line.text}
        </div>
      )}
    </div>
  );
}
