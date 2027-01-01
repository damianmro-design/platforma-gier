"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BellIcon } from "@/components/nav-icons";
import NotificationsFeed from "@/components/notifications-feed";

/** Dzwonek w górnej belce: rozwija listę powiadomień bez przechodzenia na osobną stronę. */
export default function NotificationBell({ user, count }: { user: string; count: number }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("mousedown", outside);
    document.addEventListener("touchstart", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("touchstart", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  // Na telefonie panel ma szerokość całej belki, na komputerze wisi pod dzwonkiem.
  return (
    <div ref={root} className="sm:relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="powiadomienia-panel"
        aria-label={"Powiadomienia, nieprzeczytane: " + count}
        className={`relative whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-black text-white transition hover:bg-white/10 sm:px-3 sm:py-2.5 ${open ? "border-violet-300/50 bg-violet-400/20" : "border-white/10 bg-white/5"}`}
      >
        <BellIcon />{" "}
        {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-[10px] font-black leading-none text-white ring-2 ring-[#050713] sm:static sm:ml-1 sm:inline-grid sm:h-auto sm:px-2 sm:py-0.5 sm:text-xs sm:ring-0">{count > 99 ? "99+" : count}</span>}
      </button>
      {open && (
        <section
          id="powiadomienia-panel"
          aria-label="Powiadomienia"
          className="absolute inset-x-2 top-full z-[60] mt-2 flex max-h-[75vh] flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#0b0e20] text-white shadow-2xl sm:left-auto sm:right-0 sm:w-96"
        >
          <h2 className="px-5 pb-2 pt-4 text-lg font-black">Powiadomienia</h2>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            <NotificationsFeed user={user} onNavigate={() => setOpen(false)} />
          </div>
          <Link href="/powiadomienia" onClick={() => setOpen(false)} className="border-t border-white/10 px-5 py-3 text-center text-sm font-black text-violet-200 hover:bg-white/[.05]">Wszystkie i ustawienia</Link>
        </section>
      )}
    </div>
  );
}
