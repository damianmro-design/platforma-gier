import type { Metadata } from "next";
import Link from "next/link";
import { Gras } from "@/components/gras";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { GRAS_FAQ, GRAS_GAMES } from "@/lib/gras-asystent";
import { DEFAULT_COVER } from "@/lib/zagraj-shop";

const title = "Graś, asystent zaGRAj";
const description = "Zapytaj Grasia o zasady gier, dołączanie do pokoju, granie na telewizorze i problemy w trakcie gry.";

export const metadata: Metadata = { title, description, robots: { index: true, follow: true }, alternates: { canonical: "/gracz/gras" } };

const card = "rounded-[28px] border border-white/[.08] bg-[#0d0f1e]";
const heading = "text-lg font-black";

export default function GrasProfilePage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[100dvh] bg-[#050713] px-4 pb-16 pt-6 text-zinc-100 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <section className={card + " overflow-hidden"}>
            <div className="h-36 sm:h-48" style={{ background: DEFAULT_COVER }} />
            <div className="flex flex-col gap-5 px-5 pb-7 sm:flex-row sm:items-end sm:px-8">
              <span className="-mt-20 grid h-36 w-36 shrink-0 place-items-center rounded-full border-[6px] border-[#0d0f1e] bg-[#1b1038]">
                <Gras game="zagraj" mood="happy" size={112} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Graś</h1>
                  <span className="rounded-full bg-violet-500/20 px-3 py-1 text-xs font-bold text-violet-200">Asystent zaGRAj</span>
                </div>
                <p className="mt-2 text-sm text-zinc-300">Nastrój: <strong className="text-white">🎉 Imprezowo</strong></p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-emerald-300"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />Zawsze na miejscu</p>
              </div>
              <Link href="/wiadomosci/gras" className="inline-flex min-h-12 items-center justify-center rounded-full bg-violet-600 px-7 text-base font-black text-white transition hover:bg-violet-500">
                💬 Napisz do Grasia
              </Link>
            </div>
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <section className={card + " p-6"}>
              <h2 className={heading}>O mnie</h2>
              <p className="mt-3 leading-relaxed text-zinc-200">
                Gospodarz, konferansjer i jedyny gracz z anteną na głowie. Znam zasady wszystkich gier i wiem, co zrobić, gdy kod nie działa albo kogoś wyrzuciło z pokoju.
              </p>
              <p className="mt-3 leading-relaxed text-zinc-200">
                Jestem automatem, nie człowiekiem. Jak czegoś nie wiem, mówię wprost i daję kontakt do zespołu. Konta do rozmowy nie potrzebujesz.
              </p>
            </section>
            <section className={card + " p-6"}>
              <h2 className={heading}>Od tego zacznij</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {GRAS_FAQ.map((question) => (
                  <li key={question}>
                    <Link href={`/wiadomosci/gras?pytanie=${encodeURIComponent(question)}`} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-white/[.05] px-4 py-3 text-sm font-bold transition hover:bg-white/10">
                      {question}<span aria-hidden="true" className="text-violet-300">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className={card + " mt-5 p-6"}>
            <h2 className={heading}>Zapytaj o zasady gry</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {GRAS_GAMES.map((game) => (
                <li key={game.slug}>
                  <Link
                    href={`/wiadomosci/gras?gra=${game.slug}&pytanie=${encodeURIComponent(`Zasady: ${game.name}`)}`}
                    className="flex h-full flex-col items-center gap-2 rounded-2xl bg-white/[.04] p-4 text-center transition hover:bg-white/[.08]"
                  >
                    <Gras game={game.costume} size={72} />
                    <span className="text-sm font-black">{game.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
