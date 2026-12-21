import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_AUTH_KEY, PARTYPLAY_AUTH_URL } from "@/lib/partyplay-auth";

export type PublishedArticle = {
 slug: string; category_slug: string; title: string; description: string;
 body_markdown: string; seo_title: string; published_at: string; updated_at: string;
};
export type ArticleSummary = Omit<PublishedArticle, "body_markdown">;
export type ArticleCategory = { slug: string; name: string };
function client() {
 return createClient(PARTYPLAY_AUTH_URL, PARTYPLAY_AUTH_KEY, {
 auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
 global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
 });
}
export const getPublishedArticles = cache(async (): Promise<ArticleSummary[]> => {
 const {data,error} = await client().from("zagraj_seo_published")
 .select("slug,category_slug,title,description,seo_title,published_at,updated_at")
 .order("published_at",{ascending:false});
 if(error) throw new Error("Article catalog unavailable");
 return (data ?? []) as ArticleSummary[];
});
export const getPublishedArticle = cache(async (slug:string): Promise<PublishedArticle|null> => {
 if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
 const {data,error} = await client().from("zagraj_seo_published").select("*").eq("slug",slug).maybeSingle();
 if(error) throw new Error("Article unavailable");
 return data as PublishedArticle|null;
});
export const getArticleCategories = cache(async (): Promise<ArticleCategory[]> => {
 const {data,error} = await client().from("zagraj_seo_categories").select("slug,name").order("name");
 if(error) throw new Error("Article categories unavailable");
 return (data ?? []) as ArticleCategory[];
});
