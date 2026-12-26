"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gras, type GrasMood } from "@/components/gras";

const LINES: { text: string; mood: GrasMood }[] = [
  { text: "Siema! Jestem Graś. Nie macie prowadzącego? Ja poprowadzę.", mood: "happy" },
  { text: "Ja prowadzę. Wy się bawicie.", mood: "happy" },
  { text: "Nie jestem prowadzącym z telewizji, ale show zrobię lepsze. I bez reklam.", mood: "idle" },
  { text: "Telefon to tylko pilot. Najlepsze dzieje się przy stole.", mood: "idle" },
  { text: "Nuda na imprezie? Daj mi 20 sekund.", mood: "tense" },
];

/** Graś wita gości na stronie głównej i co kilka sekund rzuca nowym tekstem. */
export function GrasGreeter({ className = "", size = 128 }: { className?: string; size?: number }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % LINES.length), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const line = LINES[index];
  return (
    <div className={`relative mb-4 items-end gap-3 sm:gap-4 ${className}`}>
      <Gras game="zagraj" mood={line.mood} size={size} className="drop-shadow-[0_18px_30px_rgba(124,58,237,.35)]" />
      <div className="relative mb-6 min-w-0 flex-1 rounded-3xl bg-white px-4 py-3 text-slate-950 shadow-[0_16px_40px_rgba(0,0,0,.35)] sm:px-5">
        <span aria-hidden="true" className="absolute -left-2 bottom-5 h-4 w-4 rotate-45 bg-white" />
        <p className="text-[11px] font-black tracking-[.08em] text-violet-700">Graś · gospodarz zaGRAj</p>
        <p key={index} className="gras-line mt-1 text-base font-black leading-snug sm:text-lg">
          {line.text}
        </p>
      </div>
    </div>
  );
}

const ROSTER: { slug: string; name: string; href: string; line: string }[] = [
  { slug: "zakrecone-haslo", name: "Zakręcone Hasło", href: "/gry/zakrecone-haslo", line: "Kręcę z wami hasłami" },
  { slug: "pod-przykrywka", name: "Pod Przykrywką", href: "/gry/pod-przykrywka", line: "Agent w akcji" },
  { slug: "akta-nocy", name: "Akta Nocy", href: "/gry/akta-nocy", line: "Detektyw na tropie" },
  { slug: "co-ludzie-powiedza", name: "Co Wy na to?", href: "/gry/co-wy-na-to", line: "Prowadzący teleturnieju" },
  { slug: "tylko-my", name: "Tylko My", href: "/gry/tylko-my", line: "Specjalista od par" },
  { slug: "szyfr", name: "Szyfr", href: "/gry/szyfr", line: "Łamacz kodów" },
  { slug: "va-banque", name: "Licytacja", href: "/gry/licytacja", line: "Licytator z monoklem" },
  { slug: "zasieg", name: "Zasięg", href: "#gry", line: "Zdobywca map" },
  { slug: "polowanie-na-milionera", name: "Polowanie na Milionera", href: "#gry", line: "Strażnik miliona" },
];

/** Sekcja „Poznaj Grasia”: kim jest i jego stroje w każdej grze. */
export function GrasSection() {
  return (
    <section id="gras" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8" aria-labelledby="gras-heading">
      <div className="overflow-hidden rounded-[2rem] border border-violet-400/20 bg-[radial-gradient(circle_at_15%_20%,rgba(124,58,237,.25),transparent_45%),linear-gradient(135deg,#0d0a1f,#0a0d1c)] p-7 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <Gras game="zagraj" mood="happy" size={150} className="drop-shadow-[0_24px_40px_rgba(124,58,237,.4)]" />
            <p className="mt-6 text-[11px] font-black uppercase tracking-[.25em] text-cyan-300">Poznaj Grasia</p>
            <h2 id="gras-heading" className="mt-2 text-3xl font-black tracking-[-.045em] sm:text-4xl">
              Ja prowadzę. Wy się bawicie.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-7 text-zinc-400">
              Graś to gospodarz zaGRAj. W części gier prowadzi rozgrywkę za was, więc nikt nie musi siedzieć z boku, a w pozostałych komentuje każdą rundę. Do każdej gry przebiera się w jej strój. Nie znacie zasad albo coś nie działa? Napiszcie do niego.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/wiadomosci/gras" className="inline-flex min-h-12 items-center rounded-2xl bg-violet-600 px-5 text-sm font-black text-white transition hover:bg-violet-500">💬 Zapytaj Grasia</Link>
              <Link href="/gracz/gras" className="inline-flex min-h-12 items-center rounded-2xl border border-white/15 px-5 text-sm font-black transition hover:bg-white/10">Zobacz profil</Link>
            </div>
          </div>
          <ul className="grid grid-cols-3 gap-3 sm:gap-4">
            {ROSTER.map((item) => (
              <li key={item.slug}>
                <Link
                  href={item.href}
                  className="group flex h-full flex-col items-center rounded-2xl border border-white/8 bg-white/[.03] p-3 text-center transition hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[.06] sm:p-4"
                >
                  <Gras game={item.slug} mood="idle" size={72} className="transition group-hover:scale-110" />
                  <span className="mt-2 text-xs font-black leading-4 text-white sm:text-sm">{item.name}</span>
                  <span className="mt-1 hidden text-[11px] leading-4 text-zinc-500 sm:block">{item.line}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
