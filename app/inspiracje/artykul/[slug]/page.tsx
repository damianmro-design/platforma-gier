import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedArticle } from "@/lib/zagraj-public-articles-server";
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
 const url=`https://zagraj.fun/inspiracje/artykul/${a.slug}`;
 const schema={"@context":"https://schema.org","@type":"Article",headline:a.title,description:a.description,datePublished:a.published_at,dateModified:a.updated_at,inLanguage:"pl",mainEntityOfPage:url,publisher:{"@type":"Organization",name:"zaGRAj",url:"https://zagraj.fun"}};
 return <main className="mx-auto max-w-3xl px-5 py-12">
 <nav aria-label="Ścieżka nawigacji"><Link href="/">zaGRAj</Link> / <Link href="/inspiracje">Inspiracje</Link></nav>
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
 </main>;
}
