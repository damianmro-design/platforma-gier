"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import GiftArt from "@/components/gift-art";
import { shopErrorMessage, type ShopState } from "@/lib/zagraj-shop";

/** Okno wyboru prezentu dla innego gracza. */
export default function GiftDialog({ recipientId, recipientName, onClose, onSent }: { recipientId: string; recipientName: string; onClose: () => void; onSent: () => void }) {
  const [state, setState] = useState<ShopState | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
    void createPartyPlayAuthClient()
      .rpc("zagraj_shop_state")
      .then(({ data, error: loadError }) => {
        if (loadError || !data) setError("Nie udało się wczytać prezentów.");
        else setState(data as ShopState);
      });
  }, []);

  const gifts = state?.items.filter((item) => item.category === "gift") ?? [];
  const chosen = gifts.find((item) => item.id === picked) ?? null;

  async function send() {
    if (!chosen || busy) return;
    setBusy(true);
    setError("");
    const { error: sendError } = await createPartyPlayAuthClient().rpc("zagraj_send_gift", { p_recipient: recipientId, p_item: chosen.id });
    setBusy(false);
    if (sendError) return setError(shopErrorMessage(sendError.message));
    onSent();
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={`Prezent dla ${recipientName}`}
      className="m-auto w-[min(92vw,460px)] rounded-[28px] border border-white/10 bg-[#0d0f1e] p-0 text-zinc-100 backdrop:bg-black/70">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">Prezent dla {recipientName}</h2>
            <p className="mt-1 text-sm text-zinc-400">Prezent pojawi się na profilu tej osoby z Twoim imieniem.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Zamknij" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-lg">×</button>
        </div>
        <p className="mt-4 text-sm">Masz <strong className="text-amber-200">{state?.balance ?? "…"} żetonów</strong></p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {gifts.map((item) => {
            const affordable = (state?.balance ?? 0) >= item.price;
            const on = picked === item.id;
            return (
              <button key={item.id} type="button" disabled={!affordable} aria-pressed={on} onClick={() => setPicked(item.id)}
                className={"rounded-2xl border p-2 text-center transition disabled:opacity-40 " + (on ? "border-violet-400 bg-violet-500/25" : "border-white/10 bg-white/[.03] hover:bg-white/[.07]")}>
                <GiftArt id={item.id} size={52} className="mx-auto block" />
                <span className="block text-xs font-bold">{item.name}</span>
                <span className="block text-[11px] text-amber-200">{item.price} Ż</span>
              </button>
            );
          })}
        </div>
        {error && <p role="status" className="mt-3 text-sm text-amber-200">{error}</p>}
        <button type="button" disabled={!chosen || busy} onClick={() => void send()}
          className="mt-5 min-h-12 w-full rounded-full bg-violet-600 font-bold text-white hover:bg-violet-500 disabled:opacity-50">
          {busy ? "Wysyłanie…" : chosen ? `Wyślij: ${chosen.name} za ${chosen.price} Ż` : "Wybierz prezent"}
        </button>
        <Link href="/sklep" className="mt-3 block text-center text-sm text-violet-300">Sklep i zasady zdobywania żetonów</Link>
      </div>
    </dialog>
  );
}
