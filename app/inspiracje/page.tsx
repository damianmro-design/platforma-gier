import type { Metadata } from "next";
import Link from "next/link";
import CompanyEventBanner from "@/components/company-event-banner";
import EveningCover from "@/components/evening-cover";
import EveningPicker from "@/components/evening-picker";
import PartyTools from "@/components/party-tools";
import { peopleLabel } from "@/lib/evenings";
import { getEveningsWithCatalog } from "@/lib/evenings-server";
import { isNewYearSeason } from "@/lib/party-tools.mjs";
import { getArticleCategories, getPublishedArticles } from "@/lib/zagraj-public-articles-server";

export const dynamic = "force-dynamic";

const title = "Pomysły na gry imprezowe i domówki | zaGRAj";
const description = "Gotowe plany na domówkę, Sylwestra i wieczór we dwoje. Powiedz, ile Was jest i ile macie czasu, a dobierzemy gry i zabawy.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/inspiracje" },
  openGraph: { type: "website", title, description, url: "/inspiracje", locale: "pl_PL", siteName: "zaGRAj" },
  twitter: { card: "summary_large_image" },
};

const SHORTCUTS = [
  ["Dla dwojga", "wieczor-tylko-we-dwoje"], ["Dla dużej grupy", "duza-ekipa-szybki-start"], ["Na Sylwestra", "sylwester-do-samego-odliczania"],
  ["Bez telewizora", "misja-na-kilka-telefonow"], ["Quiz", "quiz-o-wszystko"], ["Kryminał", "sledztwo-po-kolacji"],
];

export default async function InspirationsPage() {
  const [{ catalog, evenings }, articles, categories] = await Promise.all([getEveningsWithCatalog(), getPublishedArticles(), getArticleCategories()]);
  const games = new Map(catalog.map((game) => [game.slug, game]));
  const cover = (slug: string) => { const game = games.get(slug); return game && { art: game.art, coverPath: game.coverPath }; };
  const slugs = new Set(evenings.map((evening) => evening.slug));

  return (
    <main className="overflow-x-clip">
      <EveningPicker evenings={evenings.map(({ slug, title, minPeople, maxPeople, minutes, duration, mood, cover: game, steps }) => ({
        slug, title, minPeople, maxPeople, minutes, duration, mood, game: cover(game),
        steps: steps.map((step) => ({ time: step.time, title: step.title ?? games.get(step.game ?? "")?.title ?? "" })),
      }))} />

      <section aria-labelledby="wieczory" className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:pb-24">
        <h2 id="wieczory" className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">Gotowe wieczory</h2>
        <p className="mt-3 text-slate-300">Plan minuta po minucie, gra z zaGRAj w środku i wszystko, czego potrzebujesz.</p>
        <ul className="mt-8 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {evenings.map((evening) => (
            <li key={evening.slug} className="min-w-0">
              <Link href={`/inspiracje/wieczor/${evening.slug}`} className="group block">
                <div className="overflow-hidden rounded-3xl outline-cyan-300 group-hover:outline-2"><EveningCover small game={cover(evening.cover)} /></div>
                <h3 className="mt-3 text-lg font-black leading-tight tracking-tight sm:text-xl">{evening.title}</h3>
                <p className="mt-1 text-sm leading-snug text-slate-400 sm:text-base"><span className="block">{peopleLabel(evening)}</span>{evening.duration}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CompanyEventBanner />

      <PartyTools newYear={isNewYearSeason(new Date())} />

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.7fr_1fr] lg:gap-20 lg:py-24">
        {articles.length > 0 && <div className="min-w-0">
          <h2 className="text-4xl font-black leading-none tracking-tighter sm:text-5xl">Poradniki</h2>
          <ul className="mt-6">
            {articles.map((article) => (
              <li key={article.slug} className="border-t border-white/15">
                <Link href={`/inspiracje/artykul/${article.slug}`} className="group block py-5">
                  <h3 className="text-xl font-black leading-tight tracking-tight group-hover:text-cyan-200 sm:text-2xl">{article.title}</h3>
                  <p className="mt-1.5 text-slate-300">{article.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>}
        <nav aria-label="Szybki wybór" className="min-w-0">
          <h2 className="text-3xl font-black leading-tight tracking-tight">Szukasz czegoś konkretnego?</h2>
          <ul className="mt-5 flex flex-wrap gap-2.5">
            {SHORTCUTS.filter(([, slug]) => slugs.has(slug)).map(([label, slug]) => <li key={slug}><Link href={`/inspiracje/wieczor/${slug}`} className="block rounded-2xl border border-slate-600 bg-[#14182b] px-4 py-3 font-bold! transition hover:border-cyan-300">{label}</Link></li>)}
            {categories.filter((category) => articles.some((article) => article.category_slug === category.slug)).map((category) => <li key={category.slug}><Link href={`/inspiracje/kategoria/${category.slug}`} className="block rounded-2xl border border-slate-600 bg-[#14182b] px-4 py-3 font-bold! transition hover:border-cyan-300">Poradniki: {category.name}</Link></li>)}
          </ul>
        </nav>
      </section>
    </main>
  );
}
