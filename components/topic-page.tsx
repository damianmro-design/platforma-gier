import Link from "next/link";
import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import { PlayCard } from "@/components/inspiration-cards";
import { gamePagePath } from "@/lib/game-paths";
import { getPublishedCatalogSafe } from "@/lib/zagraj-public-catalog-server";
import { getPublishedArticles } from "@/lib/zagraj-public-articles-server";

export type Topic = {
  path: string; name: string; h1: string; lead: string; facts: string;
  groups: { title: string; text: string; games: { slug: string; title: string; text: string }[] }[];
  faq: [string, string][];
  articles: string[];
  plans: { href: string; label: string }[];
};

// Strona zbierająca gry na jeden temat. Liczbę graczy i czas pokazują karty z katalogu.
export default async function TopicPage({ topic }: { topic: Topic }) {
  const [catalog, articles] = await Promise.all([getPublishedCatalogSafe(), getPublishedArticles().catch(() => [])]);
  const bySlug = new Map(catalog.filter((game) => game.isVisible && game.status !== "soon").map((game) => [game.slug, game]));
  const more = [
    ...topic.articles.flatMap((slug) => { const article = articles.find((item) => item.slug === slug); return article ? [{ href: `/inspiracje/artykul/${slug}`, label: article.title }] : []; }),
    ...topic.plans,
  ];
  return (
    <main className="overflow-x-clip">
      <section className="bg-[#fbd84c] text-[#14110a]">
        <div className="mx-auto max-w-4xl px-5 pb-12 pt-6 sm:px-8 lg:pb-16">
          <InspirationBreadcrumbs items={[{ name: "zaGRAj", href: "/" }, { name: topic.name, href: topic.path }]} />
          <h1 className="mt-8 text-balance text-5xl font-black leading-[.95] tracking-[-.06em] sm:text-6xl">{topic.h1}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed">{topic.lead}</p>
          <p className="mt-3 font-bold">{topic.facts}</p>
        </div>
      </section>
      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 lg:py-16">
        {topic.groups.map((group) => (
          <section key={group.title} className="mb-14">
            <h2 className="text-balance text-3xl font-black leading-tight tracking-tight sm:text-4xl">{group.title}</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-slate-200">{group.text}</p>
            {group.games.map(({ slug, title, text }) => {
              const game = bySlug.get(slug);
              const href = game?.external ? game.href : gamePagePath(slug);
              if (catalog.length > 0 && !game) return null;
              return (
                <div key={slug} className="mt-9">
                  <h3 className="text-2xl font-black tracking-tight">{title}</h3>
                  <p className="mt-2 max-w-2xl leading-relaxed text-slate-200">{text}</p>
                  {game && href && <PlayCard game={{ ...game, href }} heading={false} />}
                </div>
              );
            })}
          </section>
        ))}
        <section>
          <h2 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">Najczęstsze pytania</h2>
          <dl className="mt-6">
            {topic.faq.map(([question, answer]) => (
              <div key={question} className="border-t border-white/15 py-5">
                <dt className="text-lg font-black">{question}</dt>
                <dd className="mt-2 max-w-2xl leading-relaxed text-slate-200">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
        {more.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-black tracking-tight">Zaplanujcie cały wieczór</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {more.map((link) => <li key={link.href}><Link href={link.href} className="block h-full rounded-2xl border border-violet-400/30 bg-violet-500/10 p-5 font-bold! transition hover:bg-violet-500/20">{link.label}</Link></li>)}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
