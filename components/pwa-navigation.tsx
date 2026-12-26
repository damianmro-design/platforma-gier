"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cleanPwaHistory, needsLeaveConfirmation, previousPwaPath, rememberPwaPath, showPwaNavigation } from "@/lib/pwa-navigation.mjs";

import "./pwa-navigation.css";

const HISTORY_KEY = "zagraj_pwa_navigation_v1";

export default function PwaNavigation({ standalone }: { standalone: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const memory = useRef<string[]>([]);
  const hydrated = useRef(false);
  const visible = standalone && showPwaNavigation(pathname);

  useEffect(() => {
    if (!standalone) return;
    // Keep only safe paths, per app tab, across complete page navigations.
    // In browsers that disallow storage, the in-memory stack still works.
    if (!hydrated.current) {
      hydrated.current = true;
      try {
        memory.current = cleanPwaHistory(JSON.parse(window.sessionStorage.getItem(HISTORY_KEY) ?? "null"));
      } catch {
        // Retain the in-memory history.
      }
    }
    memory.current = rememberPwaPath(memory.current, pathname);
    try {
      window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(memory.current));
    } catch {
      // Navigation never depends on storage.
    }
  }, [standalone, pathname]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-pwa-navigation", visible);
    return () => document.documentElement.removeAttribute("data-pwa-navigation");
  }, [visible]);

  if (!visible) return null;

  function navigate(home: boolean) {
    if (needsLeaveConfirmation(pathname) && !window.confirm(
      "Opuścić ekran gry? Niezapisane dane mogą zostać utracone. Powrót nie cofa ruchów i nie zamyka pokoju."
    )) return;
    const target = home ? "/" : previousPwaPath(memory.current, pathname);
    // Never call browser history.back(): a direct link or redirect may point
    // outside the app or reopen a room transition, rather than a safe screen.
    router.replace(target);
  }

  return (
    <nav className="pwa-navigation" aria-label="Nawigacja aplikacji">
      <button type="button" onClick={() => navigate(false)}>
        <span aria-hidden="true">←</span> Wstecz
      </button>
      <button type="button" onClick={() => navigate(true)}>
        <span aria-hidden="true">⌂</span> Strona główna
      </button>
    </nav>
  );
}
