import { GuideCard } from "@/components/inspiration-cards";
import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedArticles, getArticleCategories } from "@/lib/zagraj-public-articles-server";
export const dynamic = "force-dynamic";
type Props = {params:Promise<{slug:string}>};
async function categoryData(slug:string){
 const [categories,articles]=await Promise.all([getArticleCategories(),getPublishedArticles()]);
 return {category:categories.find(c=>c.slug===slug),articles:articles.filter(a=>a.category_slug===slug)};
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 const {category,articles}=await categoryData(slug);
 if(!category || !articles.length) return {title:"Kategoria niedostępna",robots:{index:false,follow:false}};
 const title=category.name+" – inspiracje i pomysły | zaGRAj";
 const description="Sprawdź pomysły i poradniki zaGRAj: "+category.name+".";
 return {title,description,alternates:{canonical:`/inspiracje/kategoria/${category.slug}`},openGraph:{title,description,type:"website",locale:"pl_PL",url:`/inspiracje/kategoria/${category.slug}`,siteName:"zaGRAj"},twitter:{card:"summary_large_image"}};
}
export default async function CategoryPage({params}:Props){
 const {slug}=await params;
 const {category,articles}=await categoryData(slug);
 if(!category || !articles.length) notFound();
 return <main className="mx-auto max-w-5xl px-5 py-8">
 <InspirationBreadcrumbs items={[{name:"zaGRAj",href:"/"},{name:"Inspiracje",href:"/inspiracje"},{name:category.name,href:`/inspiracje/kategoria/${category.slug}`}]} />
 <h1 className="mt-7 text-balance text-4xl font-black tracking-tight sm:text-5xl">{category.name}</h1>
 <section aria-label="Artykuły w kategorii" className="mt-8 grid gap-5 sm:grid-cols-2">
 {articles.map(a=><GuideCard a={a} key={a.slug}/>)}
 </section>
 <Link className="mt-8 inline-block underline" href="/inspiracje">Wszystkie inspiracje</Link>
 </main>;
}
