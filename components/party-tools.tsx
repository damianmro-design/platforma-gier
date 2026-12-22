"use client";

import { useState } from "react";
import { bingoBoards, bingoItems, CHARADES, parseNames, shuffle, splitTeams } from "@/lib/party-tools.mjs";

const CARD = "flex min-w-0 flex-col rounded-[1.75rem] p-6";
const BUTTON = "mt-5 cursor-pointer self-start rounded-2xl px-6 py-3.5 font-black! transition hover:opacity-85";

// Rysuje cztery różne plansze na jednej stronie A4 gotowej do druku.
async function downloadBingo(newYear: boolean, title: string) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1654; canvas.height = 2339;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const family = getComputedStyle(document.body).fontFamily || "Arial, sans-serif";
  context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center"; context.textBaseline = "middle";
  bingoBoards(newYear).forEach((board, index) => {
    const left = 72 + (index % 2) * 777, top = 130 + Math.floor(index / 2) * 1100, cell = 241;
    context.fillStyle = "#14110a"; context.font = `900 58px ${family}`;
    context.fillText(title, left + cell * 1.5, top + 40);
    context.font = `500 28px ${family}`;
    context.fillText("Skreśl, gdy się wydarzy. Wygrywa pierwszy pełny rząd.", left + cell * 1.5, top + 100, cell * 3);
    board.forEach((label, i) => {
      const x = left + (i % 3) * cell, y = top + 140 + Math.floor(i / 3) * cell;
      context.strokeStyle = "#14110a"; context.lineWidth = 5; context.strokeRect(x, y, cell, cell);
      context.font = `700 32px ${family}`;
      const lines: string[] = [];
      for (const word of label.split(" ")) {
        const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
        if (lines.length && context.measureText(joined).width <= cell - 28) lines[lines.length - 1] = joined;
        else lines.push(word);
      }
      lines.forEach((line, n) => context.fillText(line, x + cell / 2, y + cell / 2 + (n - (lines.length - 1) / 2) * 38, cell - 20));
    });
    context.font = `700 28px ${family}`;
    context.fillText("zagraj.fun", left + cell * 1.5, top + 140 + cell * 3 + 44);
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG unavailable");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "bingo-zagraj.png"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export default function PartyTools({ newYear }: { newYear: boolean }) {
  const [deck, setDeck] = useState<string[]>(CHARADES);
  const [names, setNames] = useState("Ola, Kuba, Magda, Tomek, Iza, Bartek");
  const [mixed, setMixed] = useState<string[] | null>(null);
  const [bingoError, setBingoError] = useState(false);
  const [teamA, teamB] = splitTeams(mixed ?? parseNames(names));
  const bingoTitle = newYear ? "Bingo sylwestrowe" : "Bingo imprezowe";
  // Każde hasło pojawia się raz, zanim talia zostanie przetasowana.
  const draw = () => setDeck((current) => {
    if (current.length > 1 && current !== CHARADES) return current.slice(1);
    return shuffle(CHARADES.filter((word) => word !== current[0]));
  });

  return (
    <section aria-labelledby="narzedzia" className="bg-[#fbd84c] text-[#14110a]">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
        <h2 id="narzedzia" className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">Weź i użyj od razu</h2>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <div className={`${CARD} bg-[#14110a] text-white`}>
            <h3 className="text-lg font-bold">Hasło do kalamburów</h3>
            <p aria-live="polite" className="flex min-h-36 flex-1 items-center text-4xl font-black leading-[1.05] tracking-tighter text-[#fbd84c]">{deck[0]}</p>
            <button type="button" onClick={draw} className={`${BUTTON} bg-white text-[#14110a]!`}>Losuj następne</button>
          </div>
          <div className={`${CARD} bg-white`}>
            <h3 className="text-lg font-bold">Podziel ekipę na drużyny</h3>
            <label className="mt-3 block text-stone-600">Imiona po przecinku
              <textarea rows={2} maxLength={600} value={names} onChange={(event) => { setNames(event.target.value); setMixed(null); }} className="mt-1.5 block w-full resize-y rounded-2xl border-2 border-[#14110a] bg-white px-4 py-3 text-base text-[#14110a]" />
            </label>
            <div aria-live="polite" className="mt-4 grid flex-1 grid-cols-2 gap-4 break-words">
              <p className="min-w-0"><strong className="block">Drużyna A</strong>{teamA.join(", ")}</p>
              <p className="min-w-0"><strong className="block">Drużyna B</strong>{teamB.join(", ")}</p>
            </div>
            <button type="button" onClick={() => setMixed(shuffle(parseNames(names)))} className={`${BUTTON} bg-[#14110a] text-white!`}>Wymieszaj</button>
          </div>
          <div className={`${CARD} bg-[#ee5f9d]`}>
            <h3 className="text-lg font-bold">{bingoTitle}</h3>
            <div className="mt-4 grid flex-1 grid-cols-3 gap-1.5 text-center text-[13px] font-bold leading-tight">
              {bingoItems(newYear).slice(0, 9).map((item) => <div key={item} lang="pl" className="flex min-h-18 min-w-0 items-center justify-center hyphens-auto break-words rounded-xl bg-white p-1">{item}</div>)}
            </div>
            <button type="button" onClick={() => { setBingoError(false); downloadBingo(newYear, bingoTitle).catch(() => setBingoError(true)); }} className={`${BUTTON} bg-[#14110a] text-white!`}>Pobierz 4 plansze</button>
            {bingoError && <p role="status" className="mt-2 font-bold">Nie udało się przygotować pliku. Spróbuj w innej przeglądarce.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
