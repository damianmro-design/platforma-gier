"use client";
import { useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { createRoom } from "@/app/room-actions";
import { startComputerGame, startOnePhoneGame, startTvGame } from "@/app/tv/actions";

const ACTIONS = { room: createRoom, phone: startOnePhoneGame, tv: startTvGame, computer: startComputerGame };

/** Formularz zakładania gry. Przekazuje sesję gracza i pyta, zanim gra zajmie jedno z darmowych miejsc na koncie. */
export default function ReferralHostForm({ children, className, style, mode = "room" }: { children: ReactNode; className?: string; style?: CSSProperties; mode?: keyof typeof ACTIONS }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const waiting = useRef<FormData | null>(null);
  const [startersFree, setStartersFree] = useState(0);
  const [pending, startTransition] = useTransition();

  async function submit(data: FormData) {
    try {
      const { data: { session } } = await createPartyPlayAuthClient().auth.getSession();
      // Konto anonimowe to dla nas gość.
      if (session?.access_token && !session.user.is_anonymous) data.set("accessToken", session.access_token);
    } catch { /* Bez sesji gra gość. */ }
    const result = await ACTIONS[mode](data);
    if (!result) return;
    waiting.current = data;
    setStartersFree(result.starterConfirm.startersFree);
    dialog.current?.showModal();
  }

  function confirm() {
    const data = waiting.current;
    if (!data || pending) return;
    data.set("confirmStarter", "1");
    startTransition(async () => {
      await submit(data);
      dialog.current?.close();
    });
  }

  return <>
    <form action={submit} className={className} style={style}>{children}</form>
    <dialog ref={dialog} aria-label="Wybór darmowej gry" className="m-auto w-[min(92vw,26rem)] rounded-3xl border border-violet-300/30 bg-[#111329] p-6 text-left text-white backdrop:bg-black/70">
      <p className="text-xl font-black">Dodać tę grę do swoich?</p>
      <p className="mt-3 text-sm leading-6 text-zinc-300">Zagrasz w nią bez limitu. Darmowe gry do wybrania: {startersFree}. Wyboru nie można później zmienić.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" disabled={pending} onClick={confirm} className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-sm font-black disabled:opacity-50">{pending ? "Zakładam grę…" : "Dodaj i graj"}</button>
        <button type="button" disabled={pending} onClick={() => dialog.current?.close()} className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold">Anuluj</button>
      </div>
    </dialog>
  </>;
}
