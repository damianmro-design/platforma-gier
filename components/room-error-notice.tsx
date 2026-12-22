"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { roomErrorMessage } from "@/lib/room-error";

// Strony, które pokazują błąd pokoju same, przy swoim formularzu.
const INLINE_PAGES = new Set(["/", "/gry/tylko-my", "/gry/licytacja"]);

function readRoomError() {
  const params = new URLSearchParams(window.location.search);
  return roomErrorMessage(params.get("roomError"), params.get("code"));
}

function clearRoomErrorFromUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("roomError");
  url.searchParams.delete("code");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

/** Komunikat przy formularzu kodu (strona główna). */
export function InlineRoomError() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    // Odczyt adresu po załadowaniu strony; useSearchParams wymagałby Suspense dla całej strony głównej.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessage(readRoomError());
  }, []);
  if (!message) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm font-bold leading-6 text-amber-100">
      {message}
    </p>
  );
}

/** Pasek u góry ekranu na pozostałych stronach (np. gdy nie udało się utworzyć pokoju). */
export default function RoomErrorNotice() {
  const pathname = usePathname();
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessage(INLINE_PAGES.has(pathname) ? null : readRoomError());
  }, [pathname]);
  if (!message) return null;
  return (
    <div role="alert" className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-xl items-start gap-3 rounded-2xl border border-amber-400/30 bg-[#1a1306]/95 px-4 py-3 text-sm font-bold leading-6 text-amber-100 shadow-2xl backdrop-blur">
      <span className="flex-1">{message}</span>
      <button
        type="button"
        aria-label="Zamknij komunikat"
        onClick={() => { setMessage(null); clearRoomErrorFromUrl(); }}
        className="shrink-0 rounded-lg px-2 text-lg leading-6 text-amber-200 hover:bg-white/10"
      >
        ×
      </button>
    </div>
  );
}
