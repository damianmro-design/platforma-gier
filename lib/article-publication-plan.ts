import type {ArticleImport} from "./article-import";
export type PlannedArticle={slug:string;localDate:string;localTime:string;timezone:"Europe/Warsaw";status:"planned"};
// Calendar dates only; execution must resolve the Warsaw timezone server-side.
export function planArticleBatch(articles:ArticleImport[],startDate:string,occupiedDates:string[]=[]):PlannedArticle[]{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate))throw Error("Nieprawidłowa data.");
 const date=new Date(startDate+"T12:00:00Z");
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==startDate)throw Error("Nieprawidłowa data.");
 const occupied=new Set(occupiedDates),result:PlannedArticle[]=[];
 for(let i=0;i<366&&result.length<articles.length;i++){
  const day=date.getUTCDay(),localDate=date.toISOString().slice(0,10);
  if([1,3,5].includes(day)&&!occupied.has(localDate)){
   result.push({slug:articles[result.length].slug,localDate,localTime:"09:00",timezone:"Europe/Warsaw",status:"planned"});
   occupied.add(localDate);
  }
  date.setUTCDate(date.getUTCDate()+1);
 }
 if(result.length!==articles.length)throw Error("Brak wolnych terminów w ciągu roku.");
 return result;
}
