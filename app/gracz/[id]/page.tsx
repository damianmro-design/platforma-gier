"use client";

import BadgeArt, { badgeGameFromCode } from "@/components/badge-art";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import FramedAvatar from "@/components/framed-avatar";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { openChat, setBlock } from "@/lib/zagadaj-client";
import { getPartyPlayGameMeta } from "@/lib/partyplay-games";
import { moodText } from "@/lib/zagraj-moods";
import { memberSinceLabel, shortDateLabel, type PublicProfile } from "@/lib/zagraj-public-profile";
import CoverScene from "@/components/cover-scene";
import GiftArt from "@/components/gift-art";
import { coverStyle } from "@/lib/zagraj-shop";
import GiftDialog from "@/components/gift-dialog";

type LoadState =
  | { kind: "loading" }
  | { kind: "guest" }
  | { kind: "missing"; message: string }
  | { kind: "error" }
  | { kind: "ready"; profile: PublicProfile };

const card = "rounded-[28px] border border-white/[.08] bg-[#0d0f1e]";
const label = "text-xs font-black uppercase tracking-[0.18em] text-zinc-400";

export default function PublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [revision, setRevision] = useState(0);

  const [loadedId, setLoadedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    // Przy odświeżeniu tego samego profilu (np. po wysłaniu prezentu) nie chowamy go na czas ładowania.
    if (loadedId !== id) setState({ kind: "loading" });
    void (async () => {
      try {
        const client = createPartyPlayAuthClient();
        const { data } = await client.auth.getSession();
        const session = data.session;
        if (!session || session.user.is_anonymous) {
          if (active) setState({ kind: "guest" });
          return;
        }
        const response = await fetch(`/api/players/${encodeURIComponent(id)}`, {
          cache: "no-store",
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!active) return;
        if (response.status === 401) return setState({ kind: "guest" });
        if (response.status === 404) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          return setState({ kind: "missing", message: body.error ?? "Ten profil jest niedostępny." });
        }
        if (!response.ok) return setState({ kind: "error" });
        setState({ kind: "ready", profile: (await response.json()) as PublicProfile });
        setLoadedId(id);
      } catch {
        if (active) setState({ kind: "error" });
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, revision]);

  useEffect(() => {
    const { data } = createPartyPlayAuthClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") setRevision((value) => value + 1);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  return (
    <>
    <SiteHeader />
    <main className="min-h-[100dvh] bg-[#050713] px-4 pb-16 pt-6 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {state.kind === "loading" && <Notice icon="⏳" title="Wczytujemy profil…" />}
        {state.kind === "guest" && (
          <Notice icon="🔒" title="Profile widzą tylko zalogowani gracze">
            <Link href="/login" className="mt-5 inline-block rounded-full bg-violet-600 px-6 py-3 font-bold text-white">Zaloguj się</Link>
          </Notice>
        )}
        {state.kind === "missing" && (
          <Notice icon="🙈" title={state.message}>
            <p className="mt-2 text-sm text-zinc-400">Gracz mógł usunąć konto albo nie możecie się widzieć.</p>
            <Link href="/" className="mt-5 inline-block text-sm font-bold text-violet-300">← Wróć do gier</Link>
          </Notice>
        )}
        {state.kind === "error" && (
          <Notice icon="⚠️" title="Nie udało się wczytać profilu">
            <button type="button" onClick={reload} className="mt-5 rounded-full bg-white/10 px-5 py-2.5 font-bold">Spróbuj ponownie</button>
          </Notice>
        )}
        {state.kind === "ready" && <ProfileView profile={state.profile} onChanged={reload} />}
      </div>
    </main>
    </>
  );
}

function Notice({ icon, title, children }: { icon: string; title: string; children?: React.ReactNode }) {
  return (
    <section className={card + " mx-auto mt-10 max-w-md p-8 text-center"}>
      <p className="text-4xl" aria-hidden="true">{icon}</p>
      <h1 className="mt-3 text-xl font-black">{title}</h1>
      {children}
    </section>
  );
}

function ProfileView({ profile, onChanged }: { profile: PublicProfile; onChanged: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [gift, setGift] = useState(false);
  const self = profile.friendStatus === "self";
  const mood = moodText(profile.moodPreset, profile.moodCustom);
  const favorite = profile.favoriteGame ? getPartyPlayGameMeta(profile.favoriteGame) : null;
  const since = memberSinceLabel(profile.memberSince);

  useEffect(() => {
    document.title = `${profile.displayName} – profil gracza | zaGRAj`;
  }, [profile.displayName]);

  async function message() {
    if (busy) return;
    setBusy(true);
    setFeedback("");
    try {
      const chat = await openChat(profile.userId);
      router.push("/wiadomosci/" + encodeURIComponent(chat));
    } catch {
      setFeedback("Ten gracz nie przyjmuje teraz wiadomości od osób spoza znajomych.");
      setBusy(false);
    }
  }

  async function friend(action: "request" | "accept" | "remove") {
    if (busy) return;
    setBusy(true);
    setFeedback("");
    try {
      const { error } = await createPartyPlayAuthClient().rpc("zagraj_friend_action", { p_other: profile.userId, p_action: action });
      if (error) throw error;
      window.dispatchEvent(new Event("zagraj-friends-changed"));
      onChanged();
    } catch {
      setFeedback("Nie udało się zmienić znajomości.");
    } finally {
      setBusy(false);
    }
  }

  async function block() {
    if (busy || !window.confirm(`Zablokować gracza ${profile.displayName}? Nie będziecie widzieć swoich profili ani pisać do siebie.`)) return;
    setBusy(true);
    try {
      await setBlock(profile.userId, true);
      router.push("/wiadomosci");
    } catch {
      setFeedback("Nie udało się zablokować gracza.");
      setBusy(false);
    }
  }

  async function report(reason: "rude_name" | "rude_bio" | "harassment" | "other") {
    setReporting(false);
    setMenu(false);
    const { error } = await createPartyPlayAuthClient().rpc("zagraj_report_profile", { p_user: profile.userId, p_reason: reason });
    setFeedback(error
      ? (error.message.includes("Rate limit") ? "Wysłano zbyt wiele zgłoszeń. Spróbuj później." : "Nie udało się wysłać zgłoszenia.")
      : "Dziękujemy. Zgłoszenie trafiło do zespołu zaGRAj. Możesz też zablokować tego gracza.");
  }

  async function hideGift(giftId: number) {
    if (!window.confirm("Ukryć ten prezent na Twoim profilu?")) return;
    const { error } = await createPartyPlayAuthClient().rpc("zagraj_hide_gift", { p_gift: giftId });
    if (error) setFeedback("Nie udało się ukryć prezentu.");
    else onChanged();
  }

  const friendButton =
    profile.friendStatus === "friend"
      ? { text: "✓ Znajomi", action: "remove" as const, confirm: "Usunąć z grona znajomych?" }
      : profile.friendStatus === "incoming"
        ? { text: "Akceptuj zaproszenie", action: "accept" as const }
        : profile.friendStatus === "outgoing"
          ? { text: "Zaproszenie wysłane", action: "remove" as const, confirm: "Anulować zaproszenie?" }
          : { text: "Dodaj do znajomych", action: "request" as const };
  const messageBlocked = !profile.canMessage;

  const pill = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold disabled:opacity-50";

  return (
    <>
      <section className={card + " overflow-hidden"}>
        <div className="relative h-36 sm:h-48" style={{ background: coverStyle(profile.cover) }}>
          <CoverScene id={profile.cover} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#0d0f1e]/70" />
          {self && (
            <div className="absolute right-4 top-4 flex gap-2">
              <Link href="/sklep" className="rounded-full bg-black/40 px-4 py-2 text-sm font-bold backdrop-blur hover:bg-black/60">🎨 Zmień okładkę</Link>
              <Link href="/profil#profil-publiczny" className="rounded-full bg-black/40 px-4 py-2 text-sm font-bold backdrop-blur hover:bg-black/60">✏️ Edytuj profil</Link>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-end sm:px-8">
          <div className="-mt-14 sm:-mt-16">
            <span className="inline-flex rounded-full bg-[#0d0f1e] p-1">
              <FramedAvatar id={profile.avatar} size={104} frameId={profile.frame} verifiedLevel={15} />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-words text-3xl font-black tracking-tight sm:text-4xl">{profile.displayName}</h1>
              <span className="rounded-full bg-violet-500/20 px-3 py-1 text-xs font-bold text-violet-200">
                Poziom {profile.level.level} · {profile.level.title}
              </span>
            </div>
            <p className="mt-2 text-sm text-zinc-300">
              {mood ? (
                <>Nastrój: <strong className="text-white">{mood.icon} {mood.label}</strong></>
              ) : self ? (
                <Link href="/profil#profil-publiczny" className="text-violet-300 hover:text-violet-200">+ Ustaw nastrój</Link>
              ) : null}
              {favorite && (
                <>{mood || self ? " · " : ""}Ulubiona gra: <strong className="text-white">{favorite.label}</strong></>
              )}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
              {profile.active && (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />Aktywny teraz
                </span>
              )}
              {since && <span>Gra na zaGRAj {since}</span>}
            </p>
          </div>
          {!self && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void message()} disabled={busy || messageBlocked} title={messageBlocked ? "Ten gracz przyjmuje wiadomości tylko od znajomych" : undefined} className={pill + " bg-violet-600 text-white hover:bg-violet-500 disabled:hover:bg-violet-600"}>
                💬 Napisz
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (friendButton.confirm && !window.confirm(friendButton.confirm)) return;
                  void friend(friendButton.action);
                }}
                className={pill + " border border-white/15 bg-white/[.04] hover:bg-white/10"}
              >
                {friendButton.text}
              </button>
              <button type="button" disabled={busy} onClick={() => setGift(true)} className={pill + " border border-amber-300/30 bg-amber-300/10 text-amber-100 hover:bg-amber-300/20"}>
                🎁 Prezent
              </button>
              <div className="relative">
                <button type="button" aria-label="Więcej opcji" aria-expanded={menu} onClick={() => setMenu((value) => !value)} className="h-11 w-11 rounded-full border border-white/15 bg-white/[.04] text-lg hover:bg-white/10">
                  ⋯
                </button>
                {menu && (
                  <div className="absolute right-0 z-10 mt-2 w-56 rounded-2xl border border-white/10 bg-zinc-900 p-1 shadow-xl">
                    <button type="button" onClick={() => setReporting((v) => !v)} className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-amber-200 hover:bg-white/5">
                      🚩 Zgłoś profil
                    </button>
                    {reporting && (
                      <div className="space-y-1 border-t border-white/10 px-1 pb-1 pt-2">
                        <p className="px-2 text-[11px] font-bold uppercase tracking-[.12em] text-zinc-500">Co jest nie tak?</p>
                        {([["rude_name", "Obraźliwa nazwa"], ["rude_bio", "Obraźliwy opis"], ["harassment", "Nękanie lub groźby"], ["other", "Coś innego"]] as const).map(([value, label]) => (
                          <button key={value} type="button" onClick={() => void report(value)} className="w-full rounded-lg px-3 py-2 text-left text-sm text-zinc-200 hover:bg-white/5">{label}</button>
                        ))}
                      </div>
                    )}
                    <button type="button" onClick={() => void block()} className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-red-300 hover:bg-white/5">
                      🚫 Zablokuj gracza
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        {gift && (
          <GiftDialog recipientId={profile.userId} recipientName={profile.displayName} onClose={() => setGift(false)}
            onSent={() => { setGift(false); setFeedback("🎁 Prezent wysłany!"); onChanged(); }} />
        )}
        {!self && !feedback && messageBlocked && (
          <p className="px-5 pb-5 text-sm text-zinc-400 sm:px-8">Ten gracz przyjmuje wiadomości tylko od znajomych. Zaproś go do znajomych, a po akceptacji napiszesz do niego.</p>
        )}
        {feedback && <p role="status" className="px-5 pb-5 text-sm text-amber-200 sm:px-8">{feedback}</p>}
        <dl className="grid grid-cols-2 border-t border-white/[.08] sm:grid-cols-4">
          {[
            [profile.stats.games, "rozegrane gry"],
            [profile.stats.wins, profile.stats.wins === 1 ? "wygrana" : "wygrane"],
            [profile.stats.badges, "odznak"],
            [profile.giftsTotal, "prezentów"],
          ].map(([value, text], index) => (
            <div key={String(text)} className={"px-6 py-4 " + (index % 2 ? "border-l border-white/[.08] " : "") + (index === 2 ? "border-t border-white/[.08] sm:border-l sm:border-t-0 " : "") + (index === 3 ? "border-t border-white/[.08] sm:border-t-0" : "")}>
              <dt className="sr-only">{text}</dt>
              <dd className="text-2xl font-black">{value}</dd>
              <dd className="text-xs text-zinc-400">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="flex flex-col gap-5">
          <section className={card + " p-6"}>
            <h2 className={label}>O mnie</h2>
            {profile.about ? (
              <p className="mt-3 whitespace-pre-line break-words leading-relaxed text-zinc-200">{profile.about}</p>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">
                {self ? (
                  <>Napisz kilka słów o sobie w <Link href="/profil#profil-publiczny" className="text-violet-300">Moim profilu</Link>.</>
                ) : (
                  "Ten gracz nic jeszcze o sobie nie napisał."
                )}
              </p>
            )}
          </section>
          {profile.topGames.length > 0 && (
            <section className={card + " p-6"}>
              <h2 className={label}>Najczęściej gra</h2>
              <ul className="mt-4 space-y-3">
                {profile.topGames.map((game) => {
                  const meta = getPartyPlayGameMeta(game.gameSlug);
                  return (
                    <li key={game.gameSlug} className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.06] text-lg" aria-hidden="true">{meta.icon}</span>
                      <span className="min-w-0 flex-1 truncate font-bold">{meta.label}</span>
                      <span className="text-sm text-zinc-400">{game.gamesCompleted} {gamesWord(game.gamesCompleted)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
        <div className="flex flex-col gap-5">
          <section className={card + " p-6"}>
            <h2 className={label}>Prezenty · {profile.giftsTotal}</h2>
            {profile.gifts.length ? (
              <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
                {profile.gifts.map((item) => (
                  <li key={item.id} className="group relative rounded-2xl bg-white/[.04] p-3 text-center">
                    <GiftArt id={item.item} size={56} className="mx-auto" />
                    <p className="mt-1 truncate text-xs text-zinc-400">
                      od {item.fromId ? <Link href={`/gracz/${item.fromId}`} className="font-bold text-zinc-100 hover:text-violet-300">{item.fromName}</Link> : <strong className="text-zinc-100">{item.fromName}</strong>}
                    </p>
                    {self && (
                      <button type="button" onClick={() => void hideGift(item.id)} aria-label="Ukryj prezent" title="Ukryj prezent na profilu"
                        className="absolute right-1 top-1 hidden h-6 w-6 rounded-full bg-black/50 text-xs group-hover:block group-focus-within:block">×</button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">{self ? "Nie masz jeszcze prezentów. Znajomi mogą Ci je wysłać z Twojego profilu." : "Bądź pierwszą osobą, która wyśle prezent!"}</p>
            )}
          </section>
          <section className={card + " p-6"}>
            <h2 className={label}>Odznaki · {profile.badges.length}</h2>
            {profile.badges.length ? (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {profile.badges.slice(0, 12).map((badge) => (
                  <li key={badge.code} className="rounded-2xl bg-white/[.04] p-3">
                    <BadgeArt icon={badge.icon} gameSlug={badgeGameFromCode(badge.code)} size={48} />
                    <p className="mt-2 text-sm font-bold leading-tight">{badge.title}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">Pierwsze odznaki pojawią się po kilku grach.</p>
            )}
          </section>
          <section className={card + " p-6"}>
            <h2 className={label}>Ostatnie gry</h2>
            {profile.recent.length ? (
              <ul className="mt-2 divide-y divide-white/[.06]">
                {profile.recent.map((game, index) => {
                  const meta = getPartyPlayGameMeta(game.gameSlug);
                  return (
                    <li key={game.completedAt + index} className="flex items-center gap-3 py-3">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.06] text-lg" aria-hidden="true">{meta.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{meta.label}</span>
                        <span className="text-xs text-zinc-400">{shortDateLabel(game.completedAt)}</span>
                      </span>
                      <span className={"rounded-full px-3 py-1 text-xs font-bold " + (game.won ? "bg-emerald-500/15 text-emerald-300" : "bg-white/[.06] text-zinc-300")}>
                        {game.won ? "Wygrana" : game.placement ? `#${game.placement}` : "Ukończona"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">
                {profile.statsAvailable ? "Brak rozegranych gier na platformie." : "Nie udało się teraz wczytać historii gier."}
              </p>
            )}
          </section>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-zinc-500">
        Profil widzą tylko zalogowani gracze. Nie pokazujemy wieku, miasta ani e-maila.
      </p>
    </>
  );
}

function gamesWord(count: number) {
  if (count === 1) return "gra";
  const last = count % 10;
  const lastTwo = count % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? "gry" : "gier";
}
