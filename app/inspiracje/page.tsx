import { GuideCard } from "@/components/inspiration-cards";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedArticles, getArticleCategories } from "@/lib/zagraj-public-articles-server";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
 const articles = await getPublishedArticles();
 return {
 title: "Pomysły na gry imprezowe i domówki | zaGRAj",
 description: "Inspiracje na domówki, quizy, teleturnieje i wieczory ze znajomymi.",
 alternates: { canonical: "/inspiracje" },
 openGraph: { type: "website", title: "Pomysły na gry imprezowe i domówki | zaGRAj", description: "Inspiracje na domówki, quizy, teleturnieje i wieczory ze znajomymi.", url: "/inspiracje", locale: "pl_PL", siteName: "zaGRAj" },
 twitter: { card: "summary_large_image" },
 ...(articles.length === 0 ? { robots: { index: false, follow: true } } : {}),
 };
}
export default async function InspirationsPage() {
 const [articles,categories] = await Promise.all([getPublishedArticles(),getArticleCategories()]);
 return <main className="mx-auto max-w-5xl px-5 py-8">
 <h1 className="mt-7 text-balance text-4xl font-black tracking-tight sm:text-5xl">Nie wiesz, w co <span className="text-cyan-300">zagrać?</span></h1>
 <p className="mt-4 text-lg">Pomysły na domówki, teleturnieje i wieczory ze znajomymi.</p>
 <nav aria-label="Kategorie inspiracji" className="my-8 flex flex-wrap gap-3">
 {categories.filter(c=>articles.some(a=>a.category_slug===c.slug)).map(c=><Link className="rounded-full border border-violet-400/40 bg-violet-500/15 px-4 py-2 text-violet-200" key={c.slug} href={`/inspiracje/kategoria/${c.slug}`}>{c.name}</Link>)}
 </nav>
 <section aria-label="Najnowsze artykuły" className="grid gap-5 sm:grid-cols-2">
 {articles.map(a=><GuideCard a={a} key={a.slug}/>)}
 </section>
 {!articles.length && <p>Wkrótce pojawią się pierwsze inspiracje. <Link className="underline" href="/">Zobacz dostępne gry.</Link></p>}
 </main>;
}
