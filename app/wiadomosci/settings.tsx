"use client";
import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import Activity from "./activity";
import BlockedPlayers from "./blocked";

export type ContactMode = "everyone" | "friends" | "none";

/** Ustawienia komunikatora w okienku (ikona zębatki), żeby nie zasłaniały listy czatów. */
export default function ChatSettings({ open, onClose, onModeChange }: { open: boolean; onClose: () => void; onModeChange: (mode: ContactMode | null) => void }) {
  const [mode, setMode] = useState<ContactMode | null>(null);
  const [discovery, setDiscovery] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const client = createPartyPlayAuthClient();
        const { data: user } = await client.auth.getUser();
        if (!user.user) throw Error();
        const { data, error } = await client.from("zagadaj_settings").select("contact_mode,allow_friend_requests").eq("user_id", user.user.id).maybeSingle();
        if (error) throw error;
        const value = data?.contact_mode ?? "none";
        if (active) {
          const next: ContactMode = value === "everyone" || value === "friends" ? value : "none";
          setMode(next);
          onModeChange(next);
          setDiscovery(data?.allow_friend_requests === true);
        }
      } catch {
        if (active) setFeedback("Nie udało się odczytać ustawień.");
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function privacy(next: ContactMode) {
    if (busy || mode === null) return;
    setBusy(true); setFeedback("");
    try {
      const { error } = await createPartyPlayAuthClient().rpc("zagadaj_set_privacy", { p_mode: next });
      if (error) throw error;
      setMode(next); onModeChange(next); setFeedback("Zapisano.");
    } catch { setFeedback("Nie udało się zapisać ustawienia."); } finally { setBusy(false); }
  }

  async function changeDiscovery(next: boolean) {
    if (busy || discovery === null) return;
    setBusy(true); setFeedback("");
    try {
      const { error } = await createPartyPlayAuthClient().rpc("zagraj_set_friend_discovery", { p_allow: next });
      if (error) throw error;
      setDiscovery(next); setFeedback("Zapisano.");
    } catch { setFeedback("Nie udało się zapisać ustawienia zaproszeń."); } finally { setBusy(false); }
  }

  // Okienko jest zawsze w drzewie (tylko ukryte), bo „Activity” wysyła sygnał aktywności w tle.
  return (
    <div className={open ? "fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" : "hidden"} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Ustawienia czatu" onClick={e => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-zinc-900 p-5 text-white shadow-2xl sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black">Ustawienia czatu</h2>
          <button type="button" onClick={onClose} aria-label="Zamknij ustawienia" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg hover:bg-white/15">×</button>
        </div>
        <div className="space-y-4">
          <fieldset disabled={busy || mode === null} className="rounded-2xl bg-white/[.04] p-4">
            <legend className="sr-only">Kto może do mnie pisać</legend>
            <p className="mb-3 text-sm font-bold">Kto może zacząć ze mną rozmowę?</p>
            <div className="space-y-2">
              {([["everyone", "Wszyscy gracze"], ["friends", "Tylko znajomi"], ["none", "Nikt"]] as const).map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-white/5">
                  <input type="radio" name="contact-mode" checked={mode === value} onChange={() => void privacy(value)} className="accent-violet-500" />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-zinc-400">W rozmowach, które sam zaczniesz, zawsze dostaniesz odpowiedź.</p>
          </fieldset>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/[.04] p-4">
            <input type="checkbox" checked={discovery === true} disabled={busy || discovery === null} onChange={e => void changeDiscovery(e.target.checked)} className="mt-1 accent-violet-500" />
            <span><strong className="block text-sm">Zaproszenia do znajomych</strong><span className="text-xs text-zinc-400">Inni gracze mogą Cię znaleźć i zaprosić do znajomych.</span></span>
          </label>
          <Activity />
          <BlockedPlayers />
          {feedback && <p role="status" className="text-sm text-zinc-300">{feedback}</p>}
        </div>
      </div>
    </div>
  );
}
