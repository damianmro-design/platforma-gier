"use client";

import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { cleanReferral } from "@/lib/polecenie";
import CoverScene from "@/components/cover-scene";
import { REFERRAL_COVER, coverStyle } from "@/lib/zagraj-shop";

type Referral = { code: string; joined: number; rewarded: number };

/** Link polecający. Panel się nie pokazuje, dopóki baza nie zna poleceń. */
export default function PoleceniePanel() {
  const [referral, setReferral] = useState<Referral | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    void createPartyPlayAuthClient().rpc("zagraj_my_referral").then(({ data, error }) => {
      if (active && !error && cleanReferral(data?.code)) setReferral(data as Referral);
    });
    return () => { active = false; };
  }, []);

  if (!referral) return null;
  const url = `${window.location.origin}/rejestracja?polecenie=${referral.code}`;

  async function share() {
    const text = "Załóż konto w zaGRAj z mojego linku. Po Twojej pierwszej grze oboje dostaniemy po 100 żetonów.";
    try {
      if (navigator.share) await navigator.share({ title: "zaGRAj", text, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      }
    } catch { /* anulowane udostępnianie albo brak schowka: link jest widoczny obok */ }
  }

  return (
    <section id="polecenie" className="mt-5 scroll-mt-6 rounded-[2rem] border border-violet-300/20 bg-[#0a0d1c]/92 p-6 sm:p-8" aria-label="Zaproś znajomych do zaGRAj">
      <h2 className="text-2xl font-black">Zaproś znajomych, zgarnijcie po 100 żetonów</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-300">
        Znajoma osoba zakłada konto z Twojego linku i kończy pierwszą grę. Żetony pojawią się u Was, gdy potem otworzy swój profil. Nagrodę dostaniesz najwyżej za 10 osób w ciągu 30 dni.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="min-w-0 flex-1 select-all break-all rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-zinc-200">{url}</p>
        <button type="button" onClick={() => void share()} className="min-h-12 flex-none rounded-xl bg-violet-600 px-6 text-sm font-black hover:bg-violet-500">
          {copied ? "Skopiowano link" : "Wyślij link"}
        </button>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
        <div className="relative h-28" style={{ background: coverStyle(REFERRAL_COVER.id) }}><CoverScene id={REFERRAL_COVER.id} /></div>
        <p className="p-4 text-sm leading-6 text-zinc-200">
          {referral.rewarded > 0
            ? <>Okładka „{REFERRAL_COVER.name}” jest Twoja. <a href="/sklep" className="font-black text-violet-300">Ustaw ją w sklepie</a></>
            : <>Za pierwszą taką osobę dostaniesz też okładkę „{REFERRAL_COVER.name}”. Nie da się jej kupić.</>}
        </p>
      </div>
      <p className="mt-3 text-sm text-zinc-300">Konta z Twojego linku: {referral.joined}. Po pierwszej grze: {referral.rewarded}.</p>
    </section>
  );
}
