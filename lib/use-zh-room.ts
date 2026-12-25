"use client";

import { useCallback, useEffect, useState } from "react";
import type { ZhGameState } from "@/lib/zakrecone-haslo";
import { nextView, type ZhView } from "@/lib/zakrecone-haslo-view";

type RoomStatus = "loading" | "lobby" | "active" | "finished" | "unpaired" | "gone";

export function useZhRoom(url: string, pollMs: number, holdMs: number, enabled = true) {
  const [status, setStatus] = useState<RoomStatus>("loading");
  const [view, setView] = useState<ZhView | null>(null);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.status === 401) return setStatus("unpaired");
      if (response.status === 404) return setStatus("gone");
      if (!response.ok) return setOffline(true);
      const data = (await response.json()) as { status?: RoomStatus; room?: { status: RoomStatus }; game: ZhGameState | null };
      setOffline(false);
      setStatus(data.status ?? data.room?.status ?? "loading");
      const game = data.game;
      if (game) setView((previous) => nextView(previous, game, Date.now(), holdMs));
    } catch {
      setOffline(true);
    }
  }, [url, holdMs]);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer = 0;
    // Następne zapytanie rusza dopiero po odpowiedzi, więc wolne Wi-Fi nie tworzy kolejki.
    const tick = async () => {
      if (!document.hidden) await load();
      if (!stopped) timer = window.setTimeout(tick, pollMs);
    };
    void tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [enabled, load, pollMs]);

  const until = view?.held ? view.until : 0;
  useEffect(() => {
    if (!until) return;
    const timer = window.setTimeout(
      () => setView((current) => (current ? { ...current, held: null } : current)),
      Math.max(0, until - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [until]);

  return { status, game: view?.held ?? view?.game ?? null, latest: view?.game ?? null, spinning: Boolean(view?.held), offline, load };
}

// Telewizor i telefon nie powinny gasnąć w trakcie gry. Starsze urządzenia po prostu to pominą.
export function useScreenAwake() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const request = async () => {
      if (document.hidden || !("wakeLock" in navigator)) return;
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        lock = null;
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      document.removeEventListener("visibilitychange", request);
      void lock?.release().catch(() => {});
    };
  }, []);
}
