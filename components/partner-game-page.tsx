import Link from "next/link";
import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import { guidesForGame } from "@/lib/zagraj-article-recommendations";

export type PartnerGame = {
  slug: string; path: string; name: string; tagline: string; lead: string; facts: string;
  playHref: string; image: string; imageWidth: number; imageHeight: number;
  steps: [string, string][]; needs: string[]; faq: [string, string][];
  extra?: { href: string; label: string };
};

// Strona gry, która sama działa pod innym adresem (Zasięg, Polowanie na Milionera).
export default async function PartnerGamePage({ game }: { game: PartnerGame }) {
  const guides = await guidesForGame(game.slug);
  return (
    <main className="overflow-x-clip bg-[#050713] text-white">
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-8">
        <InspirationBreadcrumbs items={[{ name: "zaGRAj", href: "/" }, { name: game.name, href: game.path }]} />
        <div className="mt-8 grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
          <div className="min-w-0">
            <h1 className="text-balance text-5xl font-black leading-[.95] tracking-[-.05em] sm:text-6xl">
              {game.name}{" "}
              <span className="mt-4 block text-2xl font-bold leading-tight tracking-tight text-cyan-200 sm:text-3xl">{game.tagline}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-200">{game.lead}</p>
            <p className="mt-3 font-bold">{game.facts}</p>
            <a href={game.playHref} className="mt-6 inline-block rounded-2xl bg-[#fbd84c] px-7 py-4 font-black! text-[#14110a]! transition hover:bg-[#ffe780]">Zagraj teraz</a>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={game.image} alt={`Okładka gry ${game.name}`} width={game.imageWidth} height={game.imageHeight} className="h-auto w-full rounded-[1.75rem]" />
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-14 px-5 py-10 sm:px-8 lg:grid-cols-[1.7fr_1fr] lg:gap-20">
        <section className="min-w-0">
          <h2 className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">Jak grać?</h2>
          <ol className="mt-9 space-y-8">
            {game.steps.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4">
                <span aria-hidden="true" className="text-4xl font-black leading-none text-[#fbd84c]">{i + 1}</span>
                <div><h3 className="text-2xl font-black leading-tight tracking-tight">{title}</h3><p className="mt-2 max-w-2xl leading-relaxed text-slate-200">{text}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <section className="min-w-0">
          <h2 className="text-3xl font-black leading-tight tracking-tight">Co przygotować</h2>
          <ul className="mt-5">{game.needs.map((need) => <li key={need} className="border-t border-white/15 py-3.5 text-slate-200">{need}</li>)}</ul>
        </section>
      </div>
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <h2 className="text-3xl font-black leading-tight tracking-tight">Najczęstsze pytania</h2>
        <dl className="mt-6 max-w-3xl">
          {game.faq.map(([question, answer]) => <div key={question} className="border-t border-white/15 py-5"><dt className="text-lg font-black">{question}</dt><dd className="mt-2 leading-relaxed text-slate-200">{answer}</dd></div>)}
        </dl>
        <ul className="mt-8 grid gap-3 md:grid-cols-3">
          {[...(game.extra ? [game.extra] : []), ...guides.map((guide) => ({ href: `/inspiracje/artykul/${guide.slug}`, label: guide.title }))].map((link) => (
            <li key={link.href}><Link href={link.href} className="block h-full rounded-2xl border border-violet-400/30 bg-violet-500/10 p-5 font-bold! transition hover:bg-violet-500/20">{link.label}</Link></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
