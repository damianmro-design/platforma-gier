"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import GrasAvatar from "@/components/gras-avatar";
import GrasChat from "@/components/gras-chat";

/** Zdarzenie, którym każdy przycisk w grze może otworzyć Grasia. */
export const OPEN_GRAS = "zagraj:gras";

/** Graś pod ręką w poczekalni i w grze. Otwiera się na wierzchu, więc nikt nie wypada z pokoju. */
export default function GrasHelp() {
  const pathname = usePathname();
  const lobby = /^\/pokoj\/([A-Z0-9]{4,6})\/?$/i.exec(pathname);
  const playing = /^\/gra\/([^/]+)\/[A-Z0-9]{4,6}\/?$/i.exec(pathname);
  const [open, setOpen] = useState(false);
  const [lobbyGame, setLobbyGame] = useState<string | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const code = lobby?.[1] ?? null;

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_GRAS, show);
    return () => window.removeEventListener(OPEN_GRAS, show);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setOpen(false); setLobbyGame(null); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); before?.focus?.(); };
  }, [open]);

  // Poczekalnia nie ma nazwy gry w adresie, więc pytamy o nią dopiero po otwarciu Grasia.
  useEffect(() => {
    if (!open || !code) return;
    let active = true;
    void fetch(`/api/pokoj/${code}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { room?: { gameSlug?: string } } | null) => { if (active) setLobbyGame(data?.room?.gameSlug ?? ""); })
      .catch(() => { if (active) setLobbyGame(""); });
    return () => { active = false; };
  }, [open, code]);

  if (!lobby && !playing) return null;
  const game = playing ? playing[1] : lobbyGame;

  return (
    <>
      {lobby && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-4 right-4 z-[100] inline-flex items-center gap-2 rounded-full border border-violet-300/30 bg-[#140d2c]/95 py-1.5 pl-1.5 pr-4 text-sm font-black text-white shadow-2xl transition hover:bg-[#21164a]"
        >
          <GrasAvatar size={40} />
          Zapytaj Grasia
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[160] flex items-end justify-center bg-black/65 sm:items-center sm:p-4" onClick={() => setOpen(false)}>
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Rozmowa z Grasiem"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            className="flex h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-zinc-900 text-left text-white shadow-2xl outline-none sm:h-[min(720px,85vh)] sm:rounded-3xl"
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
              <GrasAvatar size={44} />
              <div className="min-w-0 flex-1">
                <strong className="block text-base font-black">Graś</strong>
                <span className="block text-xs text-zinc-400">Gra czeka w tle, nic nie stracisz z pokoju</span>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Zamknij i wróć do gry" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-xl hover:bg-white/15">×</button>
            </header>
            {game === null
              ? <p className="p-6 text-sm text-zinc-400">Graś już biegnie…</p>
              : <GrasChat game={game} inGame />}
          </div>
        </div>
      )}
    </>
  );
}
