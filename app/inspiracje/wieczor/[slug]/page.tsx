import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EveningCover from "@/components/evening-cover";
import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import ShareInvite from "@/components/share-invite";
import { gameHref, peopleLabel } from "@/lib/evenings";
import { getEveningsWithCatalog } from "@/lib/evenings-server";
import { SITE_URL } from "@/lib/site-url";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const { catalog, evenings } = await getEveningsWithCatalog();
  return { games: new Map(catalog.map((game) => [game.slug, game])), evenings, evening: evenings.find((item) => item.slug === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { evening } = await load((await params).slug);
  if (!evening) return { title: "Nie znaleziono planu", robots: { index: false, follow: false } };
  const url = `/inspiracje/wieczor/${evening.slug}`;
  const { seoTitle: title, description } = evening;
  return { title, description, alternates: { canonical: url }, openGraph: { type: "article", title, description, url, locale: "pl_PL", siteName: "zaGRAj" }, twitter: { card: "summary_large_image" } };
}

export default async function EveningPage({ params }: Props) {
  const { games, evenings, evening } = await load((await params).slug);
  if (!evening) notFound();
  const path = `/inspiracje/wieczor/${evening.slug}`;
  const first = games.get(evening.steps.find((step) => step.game)?.game ?? "");
  const position = evenings.indexOf(evening);
  const more = [1, 2, 3, 4].map((offset) => evenings[(position + offset) % evenings.length]).filter((item, i, all) => item !== evening && all.indexOf(item) === i);

  return (
    <main className="overflow-x-clip">
      <section className="bg-[#fbd84c] text-[#14110a]">
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-8 lg:pb-16">
          <InspirationBreadcrumbs items={[{ name: "zaGRAj", href: "/" }, { name: "Inspiracje", href: "/inspiracje" }, { name: evening.title, href: path }]} />
          <div className="mt-8 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.4fr_1fr]">
            <div className="min-w-0">
              <h1 className="text-balance text-5xl font-black leading-[.95] tracking-[-.06em] sm:text-7xl xl:text-[5.5rem]">{evening.title}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed">{evening.lead}</p>
              <p className="mt-3 font-bold">{peopleLabel(evening)}, {evening.duration}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#wyslij" className="rounded-2xl bg-[#14110a] px-6 py-3.5 font-black! text-white! transition hover:opacity-85">{evening.maxPeople === 2 ? "Wyślij drugiej połówce" : "Wyślij ekipie"}</a>
                {first && <a href={gameHref(first)} className="rounded-2xl border-2 border-[#14110a] px-6 py-3 font-black! transition hover:bg-black/5">Zacznij grać</a>}
              </div>
            </div>
            <div className="rounded-[1.75rem] bg-[#14110a] p-6 text-white">
              <h2 className="text-2xl font-black tracking-tight">Zanim zaczniecie</h2>
              <ul className="mt-3">
                {evening.checks.map((check) => <li key={check}><label className="flex min-h-12 cursor-pointer items-center gap-3.5 py-1.5 leading-snug"><input type="checkbox" className="size-6 shrink-0 accent-[#fbd84c]" />{check}</label></li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
        <h2 className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">Plan wieczoru</h2>
        <ol className="mt-10 space-y-12">
          {evening.steps.map((step) => {
            const game = step.game ? games.get(step.game) : undefined;
            return (
              <li key={step.time} className="grid gap-x-10 gap-y-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                <p className="text-4xl font-black leading-none tracking-tighter tabular-nums text-[#fbd84c] sm:text-[2.75rem]">{step.time}</p>
                {game ? (
                  <div className="grid overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#0f1324] md:grid-cols-2">
                    <EveningCover fill game={game} />
                    <div className="p-6">
                      <h3 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">{game.title}</h3>
                      <p className="mt-1 text-sm font-bold text-slate-400">{game.players}, {game.time}</p>
                      <p className="mt-3 leading-relaxed text-slate-200">{step.text}</p>
                      <a href={gameHref(game)} className="mt-5 inline-block rounded-2xl bg-cyan-300 px-6 py-3.5 font-black! text-slate-950! transition hover:bg-cyan-200">Zagraj teraz</a>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">{step.title}</h3>
                    <p className="mt-3 max-w-2xl leading-relaxed text-slate-200">{step.text}</p>
                    {step.ideas && <><p className="mt-4 font-bold">{step.ideasTitle}</p><ul className="mt-2 list-disc space-y-1.5 pl-6 leading-relaxed text-slate-200">{step.ideas.map((idea) => <li key={idea}>{idea}</li>)}</ul></>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <ShareInvite url={`${SITE_URL}${path}`} title={evening.title} intro={evening.maxPeople === 2 ? "Tu jest plan:" : "Tu jest plan wieczoru:"} forTwo={evening.maxPeople === 2} />
      </div>

      <section className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
        <h2 className="text-3xl font-black tracking-tighter sm:text-4xl">Inna ekipa, inny wieczór</h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {more.map((item) => (
            <li key={item.slug} className="min-w-0"><Link href={`/inspiracje/wieczor/${item.slug}`} className="block">
              <div className="overflow-hidden rounded-3xl"><EveningCover small game={games.get(item.cover)} /></div>
              <h3 className="mt-3 text-lg font-black leading-tight sm:text-xl">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-400 sm:text-base"><span className="block">{peopleLabel(item)}</span>{item.duration}</p>
            </Link></li>
          ))}
        </ul>
        <Link href="/inspiracje" className="mt-8 inline-block py-2 font-bold! underline! decoration-cyan-300! underline-offset-4">Wszystkie pomysły</Link>
      </section>
    </main>
  );
}
