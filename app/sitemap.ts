import type { MetadataRoute } from "next";
import { GAME_PAGE_SEO_FALLBACK, type GamePageSeoSlug } from "@/lib/zagraj-game-page-seo";
import { getPublishedGameCard } from "@/lib/zagraj-public-catalog-server";
import { getPublishedArticles, getArticleCategories } from "@/lib/zagraj-public-articles-server";
import { getEveningsWithCatalog } from "@/lib/evenings-server";
import { COMPANY_EVENT_PATH } from "@/lib/company-event";
import { TOPIC_LINKS } from "@/lib/game-links";
import { SITE_URL } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = Object.keys(GAME_PAGE_SEO_FALLBACK) as GamePageSeoSlug[];
  const [cards,articles,categories,{evenings}] = await Promise.all([
    Promise.all(slugs.map(async slug => ({slug,card:await getPublishedGameCard(slug)}))),
    getPublishedArticles(),
    getArticleCategories(),
    getEveningsWithCatalog(),
  ]);
  return [
    {url:SITE_URL+"/"},
    {url:SITE_URL+"/gracz/gras"},
    {url:SITE_URL+"/zagadka"},
    ...cards.filter(({card})=>card && card.isVisible && !card.external && card.status!=="soon").map(({slug,card})=>({url:SITE_URL+(card?.href?.startsWith("/") ? card.href : "/gry/"+slug)})),
    ...(articles.length ? [{url:SITE_URL+"/inspiracje"}] : []),
    {url:SITE_URL+COMPANY_EVENT_PATH},
    ...TOPIC_LINKS.map(link=>({url:SITE_URL+link.href})),
    {url:SITE_URL+"/gry/zasieg"},
    {url:SITE_URL+"/gry/polowanie-na-milionera"},
    ...evenings.map(e=>({url:SITE_URL+"/inspiracje/wieczor/"+e.slug})),
    ...articles.map(a=>({url:SITE_URL+"/inspiracje/artykul/"+a.slug,lastModified:a.updated_at})),
    ...categories.flatMap(c=>{
      const matching=articles.filter(a=>a.category_slug===c.slug);
      if(!matching.length) return [];
      return [{url:SITE_URL+"/inspiracje/kategoria/"+c.slug,lastModified:matching.reduce((latest,a)=>Date.parse(a.updated_at)>Date.parse(latest)?a.updated_at:latest,matching[0].updated_at)}];
    }),
  ];
}
