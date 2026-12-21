import {generateArticleDraft,type EditorialTopic,type GameFact,type GenerateText} from "./article-generation";
import type {QualityContext} from "./article-quality";
import type {ArticleImport} from "./article-import";
export type DraftStore={insertNew:(article:ArticleImport)=>Promise<{revision:number}>};
export async function generateAndStoreDraft(input:{topic:EditorialTopic;games:readonly GameFact[];context:QualityContext;generate:GenerateText;store:DraftStore}){
 if(input.context.existing.some(a=>a.slug===input.topic.slug))throw Error("ARTICLE_ALREADY_EXISTS");
 const result=await generateArticleDraft(input.topic,input.games,input.context,input.generate);
 const saved=await input.store.insertNew(result.article);
 if(saved.revision!==1)throw Error("UNEXPECTED_DRAFT_REVISION");
 return {slug:result.article.slug,revision:saved.revision,status:"draft" as const,quality:result.quality};
}
