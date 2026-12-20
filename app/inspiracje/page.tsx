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
 ...(articles.length === 0 ? { robots: { index: false, follow: true } } : {}),
 };
}
export default async function InspirationsPage() {
 const [articles,categories] = await Promise.all([getPublishedArticles(),getArticleCategories()]);
 return <main className="mx-auto max-w-5xl px-5 py-12">
 <Link href="/">← zaGRAj</Link>
 <h1 className="mt-8 text-4xl font-bold">Nie wiesz, w co zagrać?</h1>
 <p className="mt-4 text-lg">Pomysły na domówki, teleturnieje i wieczory ze znajomymi.</p>
 <nav aria-label="Kategorie inspiracji" className="my-8 flex flex-wrap gap-3">
 {categories.filter(c=>articles.some(a=>a.category_slug===c.slug)).map(c=><Link className="rounded-full border px-4 py-2" key={c.slug} href={`/inspiracje/kategoria/${c.slug}`}>{c.name}</Link>)}
 </nav>
 <section aria-label="Najnowsze artykuły" className="grid gap-5 sm:grid-cols-2">
 {articles.map(a=><article key={a.slug} className="rounded-2xl border p-6">
 <h2 className="text-xl font-bold"><Link href={`/inspiracje/artykul/${a.slug}`}>{a.title}</Link></h2>
 <p className="mt-3">{a.description}</p>
 <time className="mt-4 block text-sm" dateTime={a.published_at}>{new Date(a.published_at).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"})}</time>
 </article>)}
 </section>
 {!articles.length && <p>Wkrótce pojawią się pierwsze inspiracje. <Link className="underline" href="/">Zobacz dostępne gry.</Link></p>}
 </main>;
}
