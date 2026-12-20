import {parseArticleImport} from "./article-import";
export type QualityContext={categories:readonly string[];visibleGames:readonly string[];existing:readonly {slug:string;title:string;body_markdown?:string}[]};
export function checkArticleQuality(raw:string,context:QualityContext){
 const errors:string[]=[],warnings:string[]=[];
 let a;try{a=parseArticleImport(raw);}catch(e){return {passed:false,errors:[e instanceof Error?e.message:"Nieprawidłowy format"],warnings};}
 const normalize=(s:string)=>s.normalize("NFKC").toLocaleLowerCase("pl").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const words=normalize(a.body_markdown).split(/\s+/).filter(Boolean);
 if(!context.categories.includes(a.category_slug))errors.push("Nieznana kategoria.");
 for(const slug of a.game_slugs)if(!context.visibleGames.includes(slug))errors.push("Niedostępna gra: "+slug);
 if(words.length<250)warnings.push("Krótki artykuł: sprawdź kompletność.");
 if(!/^##\s+\S/m.test(a.body_markdown))errors.push("Brak nagłówków sekcji.");
 if(/<\/?(?:script|iframe|object|embed|style)\b/i.test(a.body_markdown))errors.push("Niedozwolony kod HTML.");
 for(const other of context.existing){if(other.slug===a.slug)continue;if(normalize(other.title)===normalize(a.title))errors.push("Powtórzony tytuł: "+other.slug);if(other.body_markdown&&normalize(other.body_markdown)===normalize(a.body_markdown))errors.push("Powtórzona treść: "+other.slug);}
 return {passed:errors.length===0,errors,warnings,requiresEditorialVerification:true as const};
}
