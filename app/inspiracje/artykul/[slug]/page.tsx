import { PlayCard } from "@/components/inspiration-cards";
import InspirationBreadcrumbs from "@/components/inspiration-breadcrumbs";
import ShareInvite from "@/components/share-invite";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedArticle, getArticleCategories } from "@/lib/zagraj-public-articles-server";
import { getArticleRecommendations } from "@/lib/zagraj-article-recommendations";
import { ARTICLE_IMAGE_HEIGHT, ARTICLE_IMAGE_WIDTH, parseArticleImage } from "@/lib/article-images.mjs";
import { SITE_URL } from "@/lib/site-url";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{slug:string}> };
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 const a=await getPublishedArticle(slug);
 if(!a) return {title:"Nie znaleziono artykułu",robots:{index:false,follow:false}};
 const canonical=`/inspiracje/artykul/${a.slug}`;
 return {title:a.seo_title,description:a.description,alternates:{canonical},
 openGraph:{type:"article",title:a.seo_title,description:a.description,url:canonical,publishedTime:a.published_at,modifiedTime:a.updated_at,locale:"pl_PL",siteName:"zaGRAj"},twitter:{card:"summary_large_image"}};
}
export default async function ArticlePage({params}:Props){
 const {slug}=await params;
 const a=await getPublishedArticle(slug);
 if(!a) notFound();
 const category=(await getArticleCategories()).find(c=>c.slug===a.category_slug);
 const {games,related}=await getArticleRecommendations(a.slug,a.category_slug);
 const lines=a.body_markdown.split(/\r?\n/).filter(line=>line.trim());
 const byName=new Map(games.map(g=>[g.title.toLocaleLowerCase("pl"),g] as const));
 const names=games.map(g=>g.title.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).sort((x,y)=>y.length-x.length);
 const pattern=names.length?new RegExp("(?<![\\p{L}\\p{N}])("+names.join("|")+")(?![\\p{L}\\p{N}])","giu"):null;
 const shown=new Set<string>();
 const blocks=lines.map((line,i)=>{
  const image=parseArticleImage(line);
  if(image) return {Tag:"p" as const,content:null,cards:[] as typeof games,image,i};
  const Tag:"h2"|"h3"|"p"=line.startsWith("### ")?"h3":line.startsWith("## ")?"h2":"p";
  const value=line.replace(/^#{2,3} /,"");
  const cards:typeof games=[];
  const parts=pattern?value.split(pattern):[value];
  const content=parts.map((part,j)=>{
   const game=j%2?byName.get(part.toLocaleLowerCase("pl")):undefined;
   if(!game) return part;
   if(!shown.has(game.slug)){shown.add(game.slug);cards.push(game)}
   return <Link key={j} className="font-bold text-cyan-300 underline decoration-cyan-400/70 underline-offset-4 hover:text-cyan-100" href={game.href}>{part}</Link>;
  });
  return {Tag,content,cards,image:null,i};
 });
 const forTwo=a.category_slug==="gry-dla-dwojga";
 const url=`${SITE_URL}/inspiracje/artykul/${a.slug}`;
 const schema={"@context":"https://schema.org","@type":"Article",headline:a.title,description:a.description,datePublished:a.published_at,dateModified:a.updated_at,inLanguage:"pl",mainEntityOfPage:url,image:[`${url}/opengraph-image`,...blocks.flatMap(b=>b.image?[`${SITE_URL}${b.image.src}`]:[])],publisher:{"@type":"Organization",name:"zaGRAj",url:SITE_URL}};
 return <main className="mx-auto max-w-3xl px-5 py-12">
 <InspirationBreadcrumbs items={[{name:"zaGRAj",href:"/"},{name:"Inspiracje",href:"/inspiracje"},...(category?[{name:category.name,href:`/inspiracje/kategoria/${category.slug}`}]:[]),{name:a.title,href:`/inspiracje/artykul/${a.slug}`}]} />
 <article className="mt-8">
 <h1 className="text-balance text-3xl font-black sm:text-4xl">{a.title}</h1>
 <p className="mt-4 text-lg">{a.description}</p>
 <time className="mt-4 block text-sm" dateTime={a.published_at}>{new Date(a.published_at).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"})}</time>
 <a href="#wyslij" className="mt-5 inline-block rounded-2xl bg-[#fbd84c] px-6 py-3.5 font-black! text-[#14110a]! transition hover:bg-[#ffe780]">{forTwo?"Wyślij drugiej połówce":"Wyślij ekipie"}</a>
 <div className="mt-8 space-y-4 leading-relaxed">
 {blocks.map(({Tag,content,image,i})=>image?<figure key={i} className="my-7!">
  <a href={image.src} target="_blank" rel="noopener" aria-label={`Powiększ: ${image.alt}`}>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={image.src} alt={image.alt} width={ARTICLE_IMAGE_WIDTH} height={ARTICLE_IMAGE_HEIGHT} loading="lazy" decoding="async" className="h-auto w-full rounded-2xl border border-white/10"/>
  </a>
  {image.caption && <figcaption className="mt-2.5 text-center text-sm text-slate-300">{image.caption}</figcaption>}
 </figure>:<div key={i}>
  <Tag className={Tag==="p"?"whitespace-pre-wrap text-slate-200":"mt-9 text-2xl font-black"}>{content}</Tag>
  {(Tag==="p" || blocks[i+1]?.Tag!=="p") && blocks.slice(i>0 && Tag==="p" && blocks[i-1].Tag!=="p"?i-1:i,i+1).flatMap(b=>b.cards).map(g=><PlayCard key={g.slug} game={g}/>)}
 </div>)}
 </div>
 </article>
 <ShareInvite url={url} title={a.title} forTwo={forTwo}/>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
 <aside className="mt-10 rounded-2xl border border-violet-400/40 bg-violet-500/10 p-6"><h2 className="text-xl font-bold">Czas zagrać!</h2><Link className="underline" href="/">Zobacz gry na zaGRAj</Link></aside>
  {games.filter(g=>!shown.has(g.slug)).map(g=><PlayCard key={g.slug} game={g}/>)}
 {related.length>0 && <section className="mt-8"><h2 className="text-2xl font-bold">Przeczytaj również</h2><ul className="mt-4 space-y-3">{related.map(r=><li key={r.slug}><Link className="block rounded-2xl bg-violet-500/15 p-4 font-bold text-violet-200 hover:underline" href={`/inspiracje/artykul/${r.slug}`}>{r.title}</Link></li>)}</ul></section>}
 </main>;
}
