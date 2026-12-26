"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isTvBrowser } from "@/lib/tv-device.mjs";
import PwaNavigation from "@/components/pwa-navigation";

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = {
  standalone: boolean;
  installed: boolean;
  available: boolean;
  installing: boolean;
  message: string;
  install: () => Promise<void>;
};

const PwaContext = createContext<InstallState>({
  standalone: false, installed: false, available: false, installing: false, message: "", install: async () => {},
});

export function PwaProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isTvBrowser(navigator.userAgent)) return;
    const detectStandalone = () => setStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
    );
    detectStandalone();

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstalled(false);
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => {
      setPrompt(null);
      setInstalled(true);
      setMessage("");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const media = window.matchMedia("(display-mode: standalone)");
    if (media.addEventListener) media.addEventListener("change", detectStandalone);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if (media.removeEventListener) media.removeEventListener("change", detectStandalone);
    };
  }, []);

  useEffect(() => {
    if (pathname !== "/" && pathname !== "/aplikacja") return;
    if (isTvBrowser(navigator.userAgent) || !window.isSecureContext || !("serviceWorker" in navigator)) return;
    // Registration is optional. A failure must never block browsing or play.
    navigator.serviceWorker.register("/zagraj-sw.js", { scope: "/" }).catch(() => {});
  }, [pathname]);

  async function install() {
    if (!prompt || installing) return;
    setInstalling(true);
    setPrompt(null); // The browser event can be used only once.
    setMessage("");
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setMessage(choice.outcome === "accepted"
        ? "Jeśli instalacja się zakończyła, otwórz zaGRAj z ekranu głównego."
        : "Możesz wrócić do instalacji później, korzystając z menu przeglądarki.");
    } catch {
      setMessage("Nie udało się otworzyć instalacji. Skorzystaj z poniższej instrukcji.");
    } finally {
      setInstalling(false);
    }
  }

  return <PwaContext.Provider value={{ standalone, installed, available: Boolean(prompt), installing, message, install }}><PwaNavigation standalone={standalone} />{children}</PwaContext.Provider>;
}

export default function PwaInstallAction() {
  const { standalone, installed, available, installing, message, install } = useContext(PwaContext);
  if (standalone || installed) {
    return <p role="status" className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-3 font-bold text-cyan-100">
      {standalone ? "Korzystasz już z aplikacji zaGRAj." : "Aplikacja została zainstalowana. Otwórz ją z ekranu głównego."}
    </p>;
  }
  return (
    <div className="space-y-3">
      {available || installing ? (
        <button type="button" disabled={installing} onClick={() => void install()} className="w-full rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-5 py-4 text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-60 sm:w-auto">
          {installing ? "Instalowanie…" : "Zainstaluj zaGRAj"}
        </button>
      ) : <p className="text-sm leading-6 text-zinc-300">Zainstaluj aplikację z menu swojej przeglądarki, korzystając z instrukcji poniżej.</p>}
      {message && <p role="status" className="text-sm leading-6 text-zinc-300">{message}</p>}
    </div>
  );
}
