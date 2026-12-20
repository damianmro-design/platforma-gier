import {parseArticleImport,type ArticleImport} from "./article-import";
export function parseArticleBatch(raw:string):ArticleImport[]{
 if(new TextEncoder().encode(raw).length>2000000)throw Error("Pakiet przekracza 2 MB.");
 const value:unknown=JSON.parse(raw);
 const items=Array.isArray(value)?value:[value];
 if(items.length<1||items.length>20)throw Error("Pakiet musi zawierać od 1 do 20 artykułów.");
 const seen=new Set<string>();
 return items.map((item,i)=>{
  try{const a=parseArticleImport(JSON.stringify(item));if(seen.has(a.slug))throw Error("Powtórzony adres: "+a.slug);seen.add(a.slug);return a;}
  catch(e){throw Error("Artykuł "+(i+1)+": "+(e instanceof Error?e.message:"Nieprawidłowe dane."));}
 });
}
