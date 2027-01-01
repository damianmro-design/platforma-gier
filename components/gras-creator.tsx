"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  DEFAULT_GRAS,
  GRAS_CATEGORIES,
  GRAS_HAIR_COLORS,
  grasAvatarSvg,
  isPartUnlocked,
  unlockLabel,
  type GrasConfig,
  type GrasHairColorKey,
  type GrasPart,
} from "@/lib/gras-avatar";

/** Każda z tych zakładek ma własny kolor. */
const COLOR_KEYS: Partial<Record<string, GrasHairColorKey>> = { hair: "hairc", beard: "beardc", brows: "browc" };

function Art({ config, uid, view = "-14 -34 284 284", className = "" }: { config: GrasConfig; uid: string; view?: string; className?: string }) {
  return (
    <svg
      viewBox={view}
      data-artwork="true"
      className={className}
      style={{ width: "100%", height: "auto", display: "block" }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: grasAvatarSvg(config, { uid }) }}
    />
  );
}

/** Kreator „Mój Graś”: wybór części; zablokowane pokazują, jak je zdobyć. */
export default function GrasCreator({
  initial,
  level,
  onApply,
  onClose,
}: {
  initial: GrasConfig | null;
  level: number;
  /** Zapisuje Grasia; zwraca treść błędu albo null, gdy się udało. */
  onApply: (config: GrasConfig) => Promise<string | null>;
  onClose: () => void;
}) {
  const [config, setConfig] = useState<GrasConfig>(initial ?? DEFAULT_GRAS);
  const [cat, setCat] = useState<(typeof GRAS_CATEGORIES)[number]["key"]>("color");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const colorKey = COLOR_KEYS[cat];
  const current = useMemo(() => GRAS_CATEGORIES.find((c) => c.key === cat)!, [cat]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  async function apply() {
    if (saving) return;
    setSaving(true);
    setError("");
    const failed = await onApply(config);
    setSaving(false);
    if (failed) setError(failed);
  }

  function randomize() {
    const next = { ...config };
    for (const c of GRAS_CATEGORIES) {
      const open = (c.parts as readonly GrasPart[]).filter((p) => isPartUnlocked(p.unlock, level));
      next[c.key] = open[Math.floor(Math.random() * open.length)].id;
    }
    next.hairc = GRAS_HAIR_COLORS[Math.floor(Math.random() * GRAS_HAIR_COLORS.length)].id;
    next.beardc = next.browc = next.hairc;
    setConfig(next);
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Mój Graś">
      <div className="flex max-h-[100dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#080a19] text-white shadow-2xl sm:max-h-[92vh] sm:rounded-[2rem]">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 px-5 py-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-violet-300">Kreator</p>
            <h2 className="text-xl font-black">Mój Graś</h2>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={randomize} className="rounded-xl border border-white/12 bg-white/[.05] px-3 py-2 text-sm font-black">🎲 Losuj</button>
            <button type="button" onClick={onClose} aria-label="Zamknij" className="rounded-xl border border-white/12 bg-white/[.05] px-3 py-2 text-sm font-black">✕</button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 overflow-y-auto sm:grid-cols-[minmax(220px,300px)_minmax(0,1fr)] sm:overflow-hidden">
          <div className="border-b border-white/8 p-4 sm:border-b-0 sm:border-r">
            <div className="mx-auto w-40 overflow-hidden rounded-3xl sm:w-full">
              <Art config={config} uid="creator-main" />
            </div>
            <div className="mt-3 flex items-center justify-center gap-3 text-xs font-bold text-zinc-400">
              <span className="inline-block h-11 w-11 shrink-0 overflow-hidden rounded-full"><Art config={config} uid="creator-small" view="20 22 190 190" /></span>
              Tak zobaczą Cię inni w rankingu i zaGADAj
            </div>
          </div>

          <div className="flex min-h-0 min-w-0 flex-col p-4">
            <div className="flex shrink-0 gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
              {GRAS_CATEGORIES.map((c) => (
                <button key={c.key} type="button" onClick={() => setCat(c.key)} aria-pressed={cat === c.key} className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-black ${cat === c.key ? "bg-violet-600 text-white" : "border border-white/10 bg-white/[.04] text-zinc-300"}`}>
                  {c.name}
                </button>
              ))}
            </div>

            {colorKey && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-bold text-zinc-400">Kolor:</span>
                {GRAS_HAIR_COLORS.map((h) => (
                  <button key={h.id} type="button" title={h.name} aria-label={h.name} aria-pressed={config[colorKey] === h.id} onClick={() => setConfig({ ...config, [colorKey]: h.id })} className={`h-8 w-8 rounded-full border-2 ${config[colorKey] === h.id ? "border-white" : "border-white/15"}`} style={{ background: h.hex }} />
                ))}
              </div>
            )}

            <div className="mt-3 grid min-h-0 flex-1 grid-cols-3 content-start gap-2 overflow-y-auto pb-2 sm:grid-cols-4 lg:grid-cols-5">
              {(current.parts as readonly GrasPart[]).map((p) => {
                const open = isPartUnlocked(p.unlock, level);
                const on = config[cat] === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!open}
                    onClick={() => setConfig({ ...config, [cat]: p.id })}
                    className={`rounded-2xl border-2 p-1.5 text-center ${on ? "border-violet-400 bg-violet-500/15" : "border-white/8 bg-[#0d1024]"} ${open ? "" : "cursor-not-allowed"}`}
                  >
                    <span className={`block overflow-hidden rounded-xl ${open ? "" : "opacity-40 grayscale"}`}>
                      <Art config={{ ...config, [cat]: p.id }} uid={`opt-${cat}-${p.id}`} view={cat === "item" || cat === "hat" || cat === "bg" ? "-14 -34 284 284" : "20 22 190 190"} />
                    </span>
                    <span className="mt-1 block truncate text-xs font-black">{p.name}</span>
                    <span className={`block truncate text-[10px] font-bold ${open ? "text-emerald-300" : p.unlock?.kind === "special" ? "text-pink-300" : p.unlock?.kind === "shop" ? "text-amber-300" : "text-indigo-300"}`}>
                      {open ? (p.unlock ? "Odblokowane" : "Za darmo") : p.unlock?.kind === "shop" ? `${unlockLabel(p.unlock)} · wkrótce` : unlockLabel(p.unlock)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/8 px-5 py-3">
          {error && <p role="alert" className="mr-auto text-sm font-bold text-red-300">{error}</p>}
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-black text-zinc-400">Anuluj</button>
          <button type="button" disabled={saving} onClick={() => void apply()} className="disabled:opacity-60 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-black">{saving ? "Zapisuję…" : "Ustaw jako mój awatar"}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
