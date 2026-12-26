"use client";

import { useEffect, useRef } from "react";

/**
 * Odpytuje serwer co `intervalMs`, ale:
 * - nie wysyła nowego zapytania, dopóki poprzednie nie wróci (bez korków przy wolnym serwerze),
 * - wstrzymuje się, gdy karta jest ukryta (zablokowany telefon, inna aplikacja),
 * - od razu odświeża po powrocie do karty.
 */
export function usePoll(load: () => unknown, intervalMs: number) {
  const busySince = useRef(0);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      // Zawieszone zapytanie nie blokuje odświeżania dłużej niż 10 s.
      if (!alive || (busySince.current && Date.now() - busySince.current < 10_000)) return;
      const started = Date.now();
      busySince.current = started;
      try {
        await load();
      } finally {
        if (busySince.current === started) busySince.current = 0;
      }
    };
    void run();
    const timer = window.setInterval(() => {
      if (!document.hidden) void run();
    }, intervalMs);
    const onVisible = () => {
      if (!document.hidden) void run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, intervalMs]);
}
