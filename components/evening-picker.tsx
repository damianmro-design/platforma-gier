"use client";

import Link from "next/link";
import { useState } from "react";
import EveningCover, { type EveningCoverData } from "@/components/evening-cover";
import { matchEvenings, peopleLabel, type Evening, type EveningMood } from "@/lib/evenings";

export type EveningSummary = Pick<Evening, "slug" | "title" | "minPeople" | "maxPeople" | "minutes" | "duration" | "mood"> & {
  steps: { time: string; title: string }[];
  game?: EveningCoverData;
};

const CONTROL = "rounded-2xl border border-slate-500 bg-[#14182b]";
const SELECT = `${CONTROL} h-13 max-w-full cursor-pointer px-3 text-xl font-bold text-cyan-300 sm:text-2xl`;

export default function EveningPicker({ evenings }: { evenings: EveningSummary[] }) {
  const [people, setPeople] = useState(8);
  const [minutes, setMinutes] = useState(120);
  const [mood, setMood] = useState<EveningMood>("laugh");
  const [skip, setSkip] = useState(0);
  const matches = matchEvenings(evenings, people, minutes, mood);
  const best = matches.length ? matches[skip % matches.length] : null;
  const changePeople = (next: number) => { setPeople(Math.min(20, Math.max(2, next))); setSkip(0); };

  return (
    <section className="mx-auto grid max-w-7xl items-center gap-x-14 gap-y-10 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:pb-24 lg:pt-16">
      <div className="min-w-0">
        <h1 className="text-5xl font-black leading-[.95] tracking-[-.06em] sm:text-7xl xl:text-[5.5rem]">Macie ekipę.<br />Co robimy?</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">Powiedz, ile Was jest i ile macie czasu. Dostaniesz gotowy plan wieczoru do wysłania znajomym.</p>
        <div className="mt-8 flex flex-wrap items-center gap-3 text-xl font-bold sm:text-2xl">
          <span>Jest nas</span>
          <span className={`${CONTROL} inline-flex h-13 items-center`}>
            <button type="button" aria-label="Mniej osób" disabled={people <= 2} onClick={() => changePeople(people - 1)} className="h-13 w-12 cursor-pointer text-2xl! font-bold! text-cyan-300! disabled:opacity-40">−</button>
            <span aria-live="polite" aria-label={`Liczba osób: ${people}`} className="min-w-9 text-center tabular-nums">{people}</span>
            <button type="button" aria-label="Więcej osób" disabled={people >= 20} onClick={() => changePeople(people + 1)} className="h-13 w-12 cursor-pointer text-2xl! font-bold! text-cyan-300! disabled:opacity-40">+</button>
          </span>
          <span>i mamy</span>
          <select aria-label="Ile macie czasu" className={SELECT} value={minutes} onChange={(event) => { setMinutes(Number(event.target.value)); setSkip(0); }}>
            <option value={60}>godzinę</option><option value={120}>2 godziny</option><option value={600}>cały wieczór</option>
          </select>
          <span>na</span>
          <select aria-label="Na co macie ochotę" className={SELECT} value={mood} onChange={(event) => { setMood(event.target.value as EveningMood); setSkip(0); }}>
            <option value="laugh">dużo śmiechu</option><option value="bluff">blef i sekrety</option><option value="think">ruszenie głową</option>
          </select>
        </div>
      </div>

      <div aria-live="polite" className="min-w-0 overflow-hidden rounded-[1.9rem] border border-white/15 bg-[#0f1324]">
        {best ? <>
          <EveningCover game={best.game} />
          <div className="p-6 sm:p-7">
            <h2 className="text-3xl font-black leading-tight tracking-tight">{best.title}</h2>
            <p className="mt-2 text-slate-300">{peopleLabel(best)}, {best.duration}</p>
            <ol className="mt-5 space-y-2.5">
              {best.steps.map((step) => <li key={step.time} className="flex gap-4 font-semibold"><span className="w-13 shrink-0 font-bold tabular-nums text-[#fbd84c]">{step.time}</span><span>{step.title}</span></li>)}
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/inspiracje/wieczor/${best.slug}`} className="flex-1 basis-40 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3.5 text-center font-black! transition hover:brightness-110">Zobacz plan</Link>
              {matches.length > 1 && <button type="button" onClick={() => setSkip(skip + 1)} className="flex-1 basis-32 cursor-pointer rounded-2xl border border-slate-400 px-5 py-3.5 font-black! transition hover:bg-white/10">Inny pomysł</button>}
            </div>
          </div>
        </> : <div className="p-7">
          <h2 className="text-2xl font-black">Na taki skład nie mamy jeszcze planu</h2>
          <p className="mt-2 text-slate-300">Zmień liczbę osób albo daj sobie więcej czasu. Możesz też od razu wybrać grę.</p>
          <Link href="/#gry" className="mt-5 inline-block rounded-2xl border border-slate-400 px-5 py-3.5 font-black!">Zobacz gry</Link>
        </div>}
      </div>
    </section>
  );
}
