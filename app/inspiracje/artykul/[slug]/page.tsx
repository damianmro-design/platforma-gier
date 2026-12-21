import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedArticle, getArticleCategories } from "@/lib/zagraj-public-articles-server";
import { getArticleRecommendations } from "@/lib/zagraj-article-recommendations";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{slug:string}> };
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 const a=await getPublishedArticle(slug);
 if(!a) return {title:"Nie znaleziono artykułu",robots:{index:false,follow:false}};
 const canonical=`/inspiracje/artykul/${a.slug}`;
 return {title:a.seo_title,description:a.description,alternates:{canonical},
 openGraph:{type:"article",title:a.seo_title,description:a.description,url:canonical,publishedTime:a.published_at,modifiedTime:a.updated_at,locale:"pl_PL",siteName:"zaGRAj"}};
}
export default async function ArticlePage({params}:Props){
 const {slug}=await params;
 const a=await getPublishedArticle(slug);
 if(!a) notFound();
 const category=(await getArticleCategories()).find(c=>c.slug===a.category_slug);
 const {games,related}=await getArticleRecommendations(a.slug,a.category_slug);
 const url=`https://zagraj.fun/inspiracje/artykul/${a.slug}`;
 const schema={"@context":"https://schema.org","@type":"Article",headline:a.title,description:a.description,datePublished:a.published_at,dateModified:a.updated_at,inLanguage:"pl",mainEntityOfPage:url,publisher:{"@type":"Organization",name:"zaGRAj",url:"https://zagraj.fun"}};
 return <main className="mx-auto max-w-3xl px-5 py-12">
 <InspirationBreadcrumbs items={[{name:"zaGRAj",href:"/"},{name:"Inspiracje",href:"/inspiracje"},...(category?[{name:category.name,href:`/inspiracje/kategoria/${category.slug}`}]:[]),{name:a.title,href:`/inspiracje/artykul/${a.slug}`}]} />
 <article className="mt-8">
 <h1 className="text-4xl font-bold">{a.title}</h1>
 <p className="mt-4 text-lg">{a.description}</p>
 <time className="mt-4 block text-sm" dateTime={a.published_at}>{new Date(a.published_at).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"})}</time>
 <div className="mt-8 space-y-4 leading-relaxed">
 {a.body_markdown.split(/\r?\n/).filter(line=>line.trim()).map((line,i)=>{
 if(line.startsWith("### ")) return <h3 key={i} className="text-xl font-bold">{line.slice(4)}</h3>;
 if(line.startsWith("## ")) return <h2 key={i} className="text-2xl font-bold">{line.slice(3)}</h2>;
 return <p key={i} className="whitespace-pre-wrap">{line}</p>;
 })}
 </div>
 </article>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
 <aside className="mt-10 rounded-2xl border p-6"><h2 className="text-xl font-bold">Czas zagrać!</h2><Link className="underline" href="/">Zobacz gry na zaGRAj</Link></aside>
 {games.length>0 && <section className="mt-8"><h2 className="text-2xl font-bold">Gry polecane w artykule</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{games.map(g=><div key={g.slug} className="rounded-xl border p-4"><h3 className="font-bold"><Link href={g.href}>{g.title}</Link></h3><p>{g.description}</p></div>)}</div></section>}
 {related.length>0 && <section className="mt-8"><h2 className="text-2xl font-bold">Przeczytaj również</h2><ul className="mt-4 space-y-3">{related.map(r=><li key={r.slug}><Link className="underline" href={`/inspiracje/artykul/${r.slug}`}>{r.title}</Link></li>)}</ul></section>}
 </main>;
}
