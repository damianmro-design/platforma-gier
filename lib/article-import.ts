export type ArticleImport = {slug:string;title:string;description:string;seo_title:string;category_slug:string;body_markdown:string;game_slugs:string[]};
export function parseArticleImport(raw:string):ArticleImport {
 if(new TextEncoder().encode(raw).length>200000) throw new Error("Plik jest za duży.");
 const data:unknown=JSON.parse(raw);
 if(!data||typeof data!=="object"||Array.isArray(data))throw new Error("Nieprawidłowy format artykułu.");
 const d=data as Record<string,unknown>;
 const field=(key:string,max:number)=>{const v=d[key];if(typeof v!=="string"||!v.trim()||v.length>max)throw new Error("Nieprawidłowe pole: "+key);return v.trim();};
 const slug=field("slug",120),category_slug=field("category_slug",120);
 const pattern=/^[a-z0-9]+(-[a-z0-9]+)*$/;
 if(!pattern.test(slug)||!pattern.test(category_slug))throw new Error("Nieprawidłowy adres lub kategoria.");
 const games=d.game_slugs??[];
 if(!Array.isArray(games)||games.length>100||!games.every((v:unknown)=>typeof v==="string"&&v.length<=120&&pattern.test(v)))throw new Error("Nieprawidłowe powiązania gier.");
 return {slug,category_slug,title:field("title",180),description:field("description",180),seo_title:field("seo_title",70),body_markdown:field("body_markdown",100000),game_slugs:[...new Set(games as string[])]};
}
