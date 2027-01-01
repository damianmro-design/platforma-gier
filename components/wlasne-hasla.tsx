"use client";

import { useState, type FormEvent } from "react";
import { startComputerGame, startOnePhoneGame } from "@/app/tv/actions";
import { MAX_PHRASES, parseCustomPhrases, PHRASE_MAX, TOPIC_MAX } from "@/lib/wlasne-hasla";

const FIELD = "mt-1.5 block h-13 w-full rounded-xl border border-slate-500 bg-[#050713] px-4 text-base text-white placeholder:text-slate-400";
const EXAMPLES = ["np. KASIA ZAWSZE SIĘ SPÓŹNIA", "np. WAKACJE W MIELNIE", "np. CIOCIA ROBI NAJLEPSZY SERNIK"];

/** Hasła wpisane przez ekipę. Błędy pokazujemy przed wysłaniem, żeby nikt nie tracił wpisanych haseł. */
export default function WlasneHasla() {
  const [topic, setTopic] = useState("");
  const [phrases, setPhrases] = useState<string[]>(() => Array(MAX_PHRASES).fill(""));
  const [error, setError] = useState("");

  function check(event: FormEvent) {
    const result = parseCustomPhrases(topic, phrases);
    setError("error" in result ? result.error : "");
    if ("error" in result) event.preventDefault();
  }

  return (
    <details id="wlasne-hasla" className="mt-5 max-w-xl scroll-mt-6 rounded-2xl border border-[#fbd84c]/50 bg-[#fbd84c]/[.07]">
      <summary className="cursor-pointer px-5 py-4 text-base font-black text-[#fbd84c]">Zagraj z własnymi hasłami</summary>
      <form action={startOnePhoneGame} onSubmit={check} className="px-5 pb-5">
        <p className="text-sm leading-6 text-zinc-200">
          Na urodziny, wieczór panieński albo firmową integrację. Wpisz od 1 do {MAX_PHRASES} haseł. Brakujące rundy uzupełnimy swoimi.
        </p>
        <p className="mt-2 text-sm leading-6 text-zinc-200">Znasz odpowiedzi, więc prowadź grę, a zgadywanie zostaw reszcie. Hasła trafią tylko do tego pokoju.</p>
        <label className="mt-4 block text-sm font-bold">
          Temat na planszy
          <input name="temat" value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={TOPIC_MAX} autoComplete="off" placeholder="np. 30 urodziny Kasi" className={FIELD} />
        </label>
        {phrases.map((phrase, index) => (
          <label key={index} className="mt-3 block text-sm font-bold">
            Hasło {index + 1}
            <input
              name="haslo"
              value={phrase}
              onChange={(event) => setPhrases((current) => current.map((item, i) => (i === index ? event.target.value : item)))}
              maxLength={PHRASE_MAX}
              autoComplete="off"
              placeholder={EXAMPLES[index] ?? ""}
              className={FIELD}
            />
          </label>
        ))}
        {error && <p role="alert" className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm font-bold leading-6 text-amber-100">{error}</p>}
        <button type="submit" className="mt-5 w-full rounded-2xl bg-[#fbd84c] px-6 py-4 text-base font-black! text-[#14110a]! transition hover:bg-[#ffe780]">
          Graj z jednym telefonem i telewizorem
        </button>
        <button type="submit" formAction={startComputerGame} className="mt-3 hidden w-full rounded-2xl border border-[#fbd84c]/50 px-6 py-4 text-base font-black text-[#fbd84c] md:block">
          Graj na tym komputerze
        </button>
      </form>
    </details>
  );
}
