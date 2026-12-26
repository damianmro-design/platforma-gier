"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { roomErrorAction, roomErrorMessage } from "@/lib/room-error";

// Strony, które pokazują błąd pokoju same, przy swoim formularzu.
const INLINE_PAGES = new Set(["/", "/gry/tylko-my", "/gry/licytacja"]);

// useSearchParams, a nie jednorazowy odczyt adresu: akcja często wraca na tę samą stronę
// i zmienia tylko parametry. Suspense pozwala stronom nadal renderować się statycznie.
function useRoomError() {
  const params = useSearchParams();
  const error = params.get("roomError");
  return { message: roomErrorMessage(error, params.get("code")), action: roomErrorAction(error), params };
}

function InlineMessage() {
  const { message, action } = useRoomError();
  if (!message || action) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm font-bold leading-6 text-amber-100">
      {message}
    </p>
  );
}

/** Komunikat przy formularzu kodu (strona główna). */
export function InlineRoomError() {
  return <Suspense fallback={null}><InlineMessage /></Suspense>;
}

function Notice() {
  const pathname = usePathname();
  const router = useRouter();
  const { message, action, params } = useRoomError();
  if (!message || (INLINE_PAGES.has(pathname) && !action)) return null;

  function close() {
    const next = new URLSearchParams(params);
    next.delete("roomError");
    next.delete("code");
    router.replace(pathname + (next.size ? `?${next}` : ""), { scroll: false });
  }

  return (
    <div role="alert" className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-xl items-start gap-3 rounded-2xl border border-amber-400/30 bg-[#1a1306]/95 px-4 py-3 text-sm font-bold leading-6 text-amber-100 shadow-2xl backdrop-blur">
      <span className="flex-1">
        {message}
        {action && <Link href={action.href} className="mt-2 block w-fit rounded-xl bg-amber-300 px-4 py-2 !text-zinc-950">{action.label}</Link>}
      </span>
      <button
        type="button"
        aria-label="Zamknij komunikat"
        onClick={close}
        className="shrink-0 rounded-lg px-2 text-lg leading-6 text-amber-200 hover:bg-white/10"
      >
        ×
      </button>
    </div>
  );
}

/** Pasek u góry ekranu na pozostałych stronach (np. gdy nie udało się utworzyć pokoju). */
export default function RoomErrorNotice() {
  return <Suspense fallback={null}><Notice /></Suspense>;
}
