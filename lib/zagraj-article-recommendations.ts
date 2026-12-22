import "server-only";
import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_AUTH_KEY, PARTYPLAY_AUTH_URL } from "@/lib/partyplay-auth";
import { getPublishedGameCard } from "@/lib/zagraj-public-catalog-server";
import { getPublishedArticles } from "@/lib/zagraj-public-articles-server";
import { gamePagePath } from "@/lib/game-paths";
export async function getArticleRecommendations(slug:string,category:string){
 const client=createClient(PARTYPLAY_AUTH_URL,PARTYPLAY_AUTH_KEY,{
 auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
 global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})}
 });
 const [{data,error},articles]=await Promise.all([
 client.from("zagraj_seo_article_games").select("game_slug").eq("article_slug",slug),
 getPublishedArticles()
 ]);
 if(error) throw new Error("Article game links unavailable");
 const cards=await Promise.all((data??[]).map(row=>getPublishedGameCard(row.game_slug)));
 const games=cards.flatMap(card=>{
 if(!card || !card.isVisible || card.status==="soon") return [];
 const href=card.external?card.href:gamePagePath(card.slug);
 if(!href || (card.external && !/^https:\/\//i.test(href))) return [];
 return [{...card,href}];
 });
 return {games,related:articles.filter(a=>a.slug!==slug&&a.category_slug===category).slice(0,3)};
}

export async function guidesForGame(slug:string){
 try {
  const client=createClient(PARTYPLAY_AUTH_URL,PARTYPLAY_AUTH_KEY,{
   auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
   global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})}
  });
  const [{data},articles]=await Promise.all([
   client.from("zagraj_seo_article_games").select("article_slug").eq("game_slug",slug),
   getPublishedArticles()
  ]);
  const ids=new Set(data?.map(row=>row.article_slug));
  return articles.filter(a=>ids.has(a.slug)).slice(0,3);
 } catch { return []; }
}
