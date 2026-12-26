"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { isTextClean } from "@/lib/name-filter.mjs";
import { PARTYPLAY_GAMES } from "@/lib/partyplay-games";
import {
  ABOUT_MAX,
  CUSTOM_MOOD_LEVEL,
  CUSTOM_MOOD_MAX,
  ZAGRAJ_MOODS,
  hasContactInfo,
  profileSaveErrorMessage,
} from "@/lib/zagraj-moods";

type BioRow = {
  mood_preset: string | null;
  mood_custom: string | null;
  about: string | null;
  favorite_game: string | null;
  verified_level: number | null;
};

/** Nastrój, opis i ulubiona gra widoczne na publicznym profilu gracza. */
export default function PublicProfileEditor() {
  const [userId, setUserId] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [mood, setMood] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [about, setAbout] = useState("");
  const [favorite, setFavorite] = useState("");
  const [level, setLevel] = useState(1);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const customUnlocked = level >= CUSTOM_MOOD_LEVEL;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const client = createPartyPlayAuthClient();
        const { data } = await client.auth.getUser();
        if (!data.user || data.user.is_anonymous) throw new Error("guest");
        const { data: rows, error } = await client.rpc("zagraj_my_profile_bio");
        if (error) throw error;
        const row = (Array.isArray(rows) ? rows[0] : rows) as BioRow | undefined;
        if (!active) return;
        setUserId(data.user.id);
        setMood(row?.mood_preset ?? null);
        setCustom(row?.mood_custom ?? "");
        setAbout(row?.about ?? "");
        setFavorite(row?.favorite_game ?? "");
        setLevel(Number(row?.verified_level ?? 1) || 1);
        setStatus("ready");
      } catch {
        if (active) setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const cleanCustom = customUnlocked ? custom.trim() : "";
    if (hasContactInfo(cleanCustom) || hasContactInfo(about)) {
      setNotice({ ok: false, text: profileSaveErrorMessage("PROFILE_CONTACT") });
      return;
    }
    if (!isTextClean(cleanCustom) || !isTextClean(about)) {
      setNotice({ ok: false, text: profileSaveErrorMessage("PROFILE_RUDE") });
      return;
    }
    setSaving(true);
    setNotice(null);
    const { error } = await createPartyPlayAuthClient().rpc("zagraj_set_profile_bio", {
      p_mood_preset: mood,
      p_mood_custom: cleanCustom || null,
      p_about: about.trim() || null,
      p_favorite_game: favorite || null,
    });
    setSaving(false);
    setNotice(error ? { ok: false, text: profileSaveErrorMessage(error.message) } : { ok: true, text: "Zapisane. Tak widzą Cię teraz inni gracze." });
  }

  return (
    <section id="profil-publiczny" className="mt-5 scroll-mt-6 rounded-[2rem] border border-white/10 bg-[#0a0d1c]/92 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-black uppercase tracking-[.24em] text-violet-300">PROFIL PUBLICZNY</span>
          <h2 className="mt-2 text-2xl font-black">Jak widzą Cię inni gracze</h2>
          <p className="mt-1 text-sm text-zinc-400">Profil widzą tylko zalogowani gracze. Nie pokazujemy wieku, miasta ani e-maila.</p>
        </div>
        {userId && (
          <Link href={`/gracz/${userId}`} className="rounded-full border border-violet-300/30 bg-violet-400/10 px-4 py-2.5 text-sm font-bold text-violet-100">
            👀 Zobacz swój profil
          </Link>
        )}
      </div>

      {status === "loading" && <p className="mt-5 text-sm text-zinc-400">Wczytywanie…</p>}
      {status === "error" && <p className="mt-5 text-sm text-amber-200">Nie udało się wczytać profilu publicznego. Odśwież stronę.</p>}
      {status === "ready" && (
        <form onSubmit={(event) => void save(event)} className="mt-6 space-y-6">
          <fieldset>
            <legend className="text-sm font-black">Nastrój</legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ZAGRAJ_MOODS.map((item) => {
                const on = mood === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setMood(on ? null : item.id)}
                    className={
                      "flex min-h-12 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-sm font-bold transition " +
                      (on ? "border-violet-400 bg-violet-500/25" : "border-white/10 bg-white/[.03] hover:bg-white/[.06]")
                    }
                  >
                    <span className="text-xl" aria-hidden="true">{item.icon}</span>
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 rounded-2xl bg-white/[.03] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="own-mood" className="text-sm font-bold">Własny nastrój</label>
                {!customUnlocked && (
                  <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">🔒 od poziomu {CUSTOM_MOOD_LEVEL}</span>
                )}
              </div>
              <input
                id="own-mood"
                value={custom}
                disabled={!customUnlocked}
                maxLength={CUSTOM_MOOD_MAX}
                onChange={(event) => setCustom(event.target.value)}
                placeholder="Np. Trenuję blef przed piątkiem"
                className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#050713] px-3 text-sm text-white placeholder:text-zinc-600 disabled:text-zinc-500"
              />
              <p className="mt-2 text-xs text-zinc-400">
                {customUnlocked
                  ? `Zastępuje gotowy nastrój. Do ${CUSTOM_MOOD_MAX} znaków, bez linków i danych kontaktowych.`
                  : `Na poziomie ${CUSTOM_MOOD_LEVEL} wpiszesz własny nastrój (do ${CUSTOM_MOOD_MAX} znaków).`}
              </p>
            </div>
          </fieldset>

          <div>
            <label htmlFor="about" className="text-sm font-black">O mnie</label>
            <textarea
              id="about"
              value={about}
              maxLength={ABOUT_MAX}
              rows={4}
              onChange={(event) => setAbout(event.target.value)}
              placeholder="Np. Wieczory z teleturniejami i blef w Pod Przykrywką. Gram głównie w piątki."
              className="mt-2 w-full rounded-2xl border border-white/10 bg-[#050713] p-3 text-sm text-white placeholder:text-zinc-600"
            />
            <p className="mt-1 flex justify-between gap-3 text-xs text-zinc-500">
              <span>Bez linków, e-maili, numerów telefonów i nazw komunikatorów.</span>
              <span>{about.length}/{ABOUT_MAX}</span>
            </p>
          </div>

          <div>
            <label htmlFor="favorite" className="text-sm font-black">Ulubiona gra</label>
            <select
              id="favorite"
              value={favorite}
              onChange={(event) => setFavorite(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#050713] px-3 text-sm text-white"
            >
              <option value="">Nie pokazuj</option>
              {PARTYPLAY_GAMES.map((game) => (
                <option key={game.slug} value={game.slug}>{game.label}</option>
              ))}
            </select>
          </div>

          {notice && (
            <p role="status" className={"rounded-xl p-3 text-sm font-bold " + (notice.ok ? "bg-emerald-400/10 text-emerald-200" : "bg-red-400/10 text-red-200")}>
              {notice.text}
            </p>
          )}
          <button type="submit" disabled={saving} className="min-h-12 w-full rounded-2xl bg-violet-600 px-5 text-sm font-black hover:bg-violet-500 disabled:opacity-50">
            {saving ? "Zapisywanie…" : "Zapisz profil publiczny"}
          </button>
        </form>
      )}
    </section>
  );
}
