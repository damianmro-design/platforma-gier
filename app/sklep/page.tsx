"use client";

import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { useCallback, useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import CoverScene, { hasCoverScene } from "@/components/cover-scene";
import GiftArt from "@/components/gift-art";
import { REFERRAL_COVER, coverStyle, shopErrorMessage, type ShopItem, type ShopState } from "@/lib/zagraj-shop";
import { TOKEN_RULES } from "@/components/token-wallet";

const card = "rounded-[28px] border border-white/[.08] bg-[#0d0f1e]";

export default function ShopPage() {
  const [state, setState] = useState<ShopState | null>(null);
  const [invited, setInvited] = useState(0);
  const [status, setStatus] = useState<"loading" | "guest" | "ready" | "error">("loading");
  const [tab, setTab] = useState<"cover" | "gift">("cover");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [myId, setMyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const client = createPartyPlayAuthClient();
      const { data } = await client.auth.getUser();
      if (!data.user || data.user.is_anonymous) return setStatus("guest");
      setMyId(data.user.id);
      const [{ data: shop, error }, referral] = await Promise.all([client.rpc("zagraj_shop_state"), client.rpc("zagraj_my_referral")]);
      setInvited(Number(referral.data?.rewarded ?? 0));
      if (error || !shop) throw error ?? new Error("shop");
      setState(shop as ShopState);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function buy(item: ShopItem) {
    if (busy) return;
    if (!window.confirm(`Kupić okładkę „${item.name}” za ${item.price} żetonów?`)) return;
    setBusy(item.id);
    setNotice(null);
    const { error } = await createPartyPlayAuthClient().rpc("zagraj_shop_buy", { p_item: item.id });
    setBusy(null);
    if (error) return setNotice({ ok: false, text: shopErrorMessage(error.message) });
    setNotice({ ok: true, text: `Okładka „${item.name}” jest Twoja i już zdobi Twój profil.` });
    void load();
  }

  async function setCover(item: string | null) {
    if (busy) return;
    setBusy(item ?? "default");
    setNotice(null);
    const { error } = await createPartyPlayAuthClient().rpc("zagraj_shop_set_cover", { p_item: item });
    setBusy(null);
    if (error) return setNotice({ ok: false, text: shopErrorMessage(error.message) });
    void load();
  }

  const items = state?.items.filter((item) => item.category === tab) ?? [];

  return (
    <>
    <SiteHeader />
    <main className="min-h-[100dvh] bg-[#050713] px-4 pb-16 pt-6 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-5xl">

        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-violet-300">Sklep zaGRAj</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Wydaj żetony zdobyte w grach</h1>
            <p className="mt-2 max-w-xl text-zinc-400">Żetonów nie da się kupić. Zdobywasz je za granie i wydajesz na wygląd profilu oraz prezenty dla innych graczy.</p>
            {myId && <Link href={`/gracz/${myId}`} className="mt-3 inline-block text-sm font-bold text-violet-300 hover:text-violet-200">👀 Zobacz mój profil publiczny →</Link>}
          </div>
          <div className={card + " flex items-center gap-3 px-5 py-4"}>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-amber-500 text-xl font-black text-amber-950" aria-hidden="true">Ż</span>
            <div>
              <strong className="block text-3xl font-black leading-none">{state?.balance ?? "…"}</strong>
              <span className="text-xs text-zinc-400">Twoje żetony</span>
            </div>
          </div>
        </header>

        <section className={card + " mt-6 p-5"}>
          <h2 className="text-xs font-black uppercase tracking-[0.18em] text-zinc-400">Jak zdobywać żetony</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {TOKEN_RULES.map((rule) => (
              <div key={rule.text} className="rounded-2xl bg-white/[.04] p-3">
                <strong className="block text-xl font-black text-amber-200">+{rule.amount}</strong>
                <span className="text-xs text-zinc-400">{rule.text}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-500">Za gry i wygrane najwyżej 200 żetonów dziennie. Żetony naliczają się, gdy otworzysz Mój profil.</p>
        </section>

        {status === "loading" && <p className="mt-8 text-zinc-400">Wczytujemy sklep…</p>}
        {status === "guest" && (
          <section className={card + " mt-8 p-8 text-center"}>
            <p className="text-lg font-bold">Zaloguj się, aby korzystać ze sklepu.</p>
            <Link href="/login?next=/sklep" className="mt-4 inline-block rounded-full bg-violet-600 px-6 py-3 font-bold">Zaloguj się</Link>
          </section>
        )}
        {status === "error" && <p className="mt-8 text-amber-200">Nie udało się wczytać sklepu. Odśwież stronę.</p>}

        {status === "ready" && state && (
          <>
            <div className="mt-8 flex gap-2" role="tablist" aria-label="Kategorie sklepu">
              {([["cover", "Wygląd profilu"], ["gift", "Prezenty"]] as const).map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className={"rounded-full px-5 py-2.5 text-sm font-bold " + (tab === id ? "bg-violet-600 text-white" : "bg-white/[.06] text-zinc-200 hover:bg-white/10")}>
                  {label}
                </button>
              ))}
            </div>

            {notice && (
              <p role="status" className={"mt-4 rounded-2xl p-3 text-sm font-bold " + (notice.ok ? "bg-emerald-400/10 text-emerald-200" : "bg-red-400/10 text-red-200")}>{notice.text}</p>
            )}

            {tab === "cover" && (
              <>
                <p className="mt-4 text-sm text-zinc-400">Okładka to tło nad Twoim profilem. Część odblokowujesz za darmo, awansując na kolejne poziomy, a część kupujesz za żetony. Zmieniasz je w dowolnej chwili.</p>
                <h2 className="mt-6 text-sm font-black uppercase tracking-[0.16em] text-zinc-400">Za poziom · darmowe</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <CoverCard name="Podstawowa" coverId={null} note="Dla każdego" active={!state.cover}
                    action={!state.cover ? null : { text: "Ustaw na profilu", onClick: () => void setCover(null) }} busy={Boolean(busy)} />
                  {items.filter((item) => item.unlockLevel).map((item) => (
                    <CoverCard key={item.id} name={item.name} coverId={item.id} active={state.cover === item.id} busy={Boolean(busy)}
                      note={item.owned ? "Odblokowana" : `🔒 od poziomu ${item.unlockLevel}`}
                      action={item.owned && state.cover !== item.id ? { text: "Ustaw na profilu", onClick: () => void setCover(item.id) } : null}
                      locked={!item.owned} />
                  ))}
                </div>
                <h2 className="mt-8 text-sm font-black uppercase tracking-[0.16em] text-zinc-400">Za zaproszenie</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <CoverCard name={REFERRAL_COVER.name} coverId={REFERRAL_COVER.id} active={state.cover === REFERRAL_COVER.id} busy={Boolean(busy)}
                    note={invited > 0 ? "Odblokowana. Dzięki za zaproszenie!" : "🔒 gdy osoba z Twojego linku skończy pierwszą grę"}
                    action={invited > 0 && state.cover !== REFERRAL_COVER.id ? { text: "Ustaw na profilu", onClick: () => void setCover(REFERRAL_COVER.id) } : null}
                    locked={invited === 0} link={invited === 0 ? { text: "Zaproś znajomych", href: "/profil#polecenie" } : undefined} />
                </div>
                <h2 className="mt-8 text-sm font-black uppercase tracking-[0.16em] text-zinc-400">Za żetony</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.filter((item) => !item.unlockLevel).map((item) => {
                    const affordable = state.balance >= item.price;
                    const active = state.cover === item.id;
                    return (
                      <CoverCard key={item.id} name={item.name} coverId={item.id} active={active} busy={Boolean(busy)}
                        note={item.owned ? "Twoja okładka" : `${item.price} żetonów`}
                        action={item.owned
                          ? active ? null : { text: "Ustaw na profilu", onClick: () => void setCover(item.id) }
                          : { text: busy === item.id ? "Kupowanie…" : affordable ? `Kup za ${item.price} Ż` : `${item.price} Ż · za mało`, onClick: () => void buy(item), primary: true, disabled: !affordable }} />
                    );
                  })}
                </div>
              </>
            )}

            {tab === "gift" && (
              <>
                <p className="mt-4 text-sm text-zinc-400">
                  Prezent wysyłasz z profilu innego gracza przyciskiem <strong className="text-white">🎁 Prezent</strong>. Prezenty widać na profilu obdarowanej osoby.
                  Dziennie możesz wysłać 10 prezentów, a jednej osobie najwyżej 3. Dziś wysłano: {state.giftsSentToday}/10.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {items.map((item) => (
                    <article key={item.id} className={card + " p-4 text-center"}>
                      <GiftArt id={item.id} size={88} className="mx-auto" />
                      <h3 className="mt-2 font-black">{item.name}</h3>
                      <p className="text-sm text-amber-200">{item.price} Ż</p>
                    </article>
                  ))}
                </div>
                <Link href="/wiadomosci" className="mt-5 inline-block rounded-full bg-white/[.08] px-5 py-3 text-sm font-bold hover:bg-white/10">
                  👥 Wybierz znajomego w zaGADAj
                </Link>
              </>
            )}
          </>
        )}
      </div>
    </main>
    </>
  );
}

function CoverCard({ name, coverId, note, active, action, busy, locked = false, link }: {
  link?: { text: string; href: string };
  name: string; coverId: string | null; note: string; active: boolean; busy: boolean; locked?: boolean;
  action: { text: string; onClick: () => void; primary?: boolean; disabled?: boolean } | null;
}) {
  return (
    <article className={card + " overflow-hidden" + (active ? " ring-2 ring-violet-400" : "")}>
      <div className={"relative h-32" + (locked ? " opacity-50 grayscale-[40%]" : "")} style={{ background: coverStyle(coverId) }}>
        <CoverScene id={coverId} />
        {hasCoverScene(coverId) && <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-black tracking-[.08em] backdrop-blur">ANIMOWANE</span>}
        {active && <span className="absolute left-3 top-3 rounded-full bg-black/50 px-3 py-1 text-xs font-bold backdrop-blur">✓ Na Twoim profilu</span>}
      </div>
      <div className="p-4">
        <h3 className="font-black">{name}</h3>
        <p className="mt-1 text-sm text-zinc-400">{note}</p>
        {action && (
          <button type="button" disabled={busy || action.disabled} onClick={action.onClick}
            className={"mt-4 min-h-11 w-full rounded-full text-sm font-bold disabled:opacity-60 " + (action.primary ? "bg-violet-600 text-white hover:bg-violet-500 disabled:bg-white/[.06] disabled:text-zinc-400" : "bg-white/[.08] hover:bg-white/[.12]")}>
            {action.text}
          </button>
        )}
        {link && <Link href={link.href} className="mt-4 flex min-h-11 w-full items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white hover:bg-violet-500">{link.text}</Link>}
      </div>
    </article>
  );
}
