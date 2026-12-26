"use client";

import { useEffect, useState } from "react";
import { inviteText, whatsAppUrl } from "@/lib/invite-message.mjs";

const FIELD = "mt-1.5 block h-13 w-full rounded-2xl border border-slate-500 bg-[#050713] px-4 text-base text-white placeholder:text-slate-400";

const FOR_GROUP = { heading: "Wyślij ekipie", poster: "Wpadasz? Gramy!", copied: "Skopiowano. Wklej w rozmowie z ekipą.", place: "np. u Kuby", opening: undefined, intro: undefined };
const FOR_TWO = { heading: "Wyślij drugiej połówce", poster: "Mam pomysł na nasz wieczór", copied: "Skopiowano. Wklej w Waszej rozmowie.", place: "np. u nas na kanapie", opening: "Mam pomysł na nasz wieczór.", intro: "Wybierasz grę?" };

export default function ShareInvite({ url, title, intro, forTwo = false }: { url: string; title: string; intro?: string; forTwo?: boolean }) {
  const copyText = forTwo ? FOR_TWO : FOR_GROUP;
  const introText = intro ?? copyText.intro;
  const [when, setWhen] = useState("");
  const [where, setWhere] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState("");
  // Przeglądarka zna tę funkcję dopiero po stronie użytkownika.
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  const text = inviteText(when, where, introText, copyText.opening);

  async function share() {
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      if ((error as Error).name !== "AbortError") setStatus("Nie udało się otworzyć udostępniania. Skopiuj zaproszenie.");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setStatus(copyText.copied);
    } catch {
      setStatus("Nie udało się skopiować. Skopiuj adres z paska przeglądarki.");
    }
  }

  return (
    <section id="wyslij" aria-labelledby="wyslij-tytul" className="mt-12 scroll-mt-6 overflow-hidden rounded-3xl border border-white/10 bg-[#12162a]">
      <div aria-live="polite" className="bg-[#fbd84c] p-6 text-[#14110a] sm:p-8">
        <p className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">{copyText.poster}</p>
        <p className="mt-3 min-h-7 break-words text-lg font-bold">{[when, where].map((part) => part.trim()).filter(Boolean).join(", ") || "Termin i miejsce do ustalenia"}</p>
      </div>
      <div className="p-6 sm:p-8">
        <h2 id="wyslij-tytul" className="text-2xl font-black">{copyText.heading}</h2>
        <p className="mt-2 text-slate-300">Dopisz, kiedy i gdzie, albo wyślij od razu. Te dane trafią tylko do wiadomości.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="font-bold">Kiedy<input className={FIELD} value={when} onChange={(event) => setWhen(event.target.value)} maxLength={40} autoComplete="off" placeholder="np. sobota, 20:00" /></label>
          <label className="font-bold">Gdzie<input className={FIELD} value={where} onChange={(event) => setWhere(event.target.value)} maxLength={40} autoComplete="off" placeholder={copyText.place} /></label>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href={whatsAppUrl(when, where, url, introText, copyText.opening)} target="_blank" rel="noopener noreferrer" className="flex-1 basis-36 rounded-2xl bg-[#fbd84c] px-5 py-3.5 text-center font-black! text-[#14110a]! transition hover:bg-[#ffe780]">WhatsApp</a>
          {canShare && <button type="button" onClick={share} className="flex-1 basis-36 cursor-pointer rounded-2xl bg-[#fbd84c] px-5 py-3.5 font-black! text-[#14110a]! transition hover:bg-[#ffe780]">Messenger i inne</button>}
          <button type="button" onClick={copy} className="flex-1 basis-36 cursor-pointer whitespace-nowrap rounded-2xl border border-slate-400 px-5 py-3.5 font-black! transition hover:bg-white/10">Kopiuj zaproszenie</button>
        </div>
        <p role="status" className="mt-3 min-h-6 text-sm text-cyan-200">{status}</p>
      </div>
    </section>
  );
}
