import type {DraftStore} from "./article-draft-ingestion";
import {parseArticleImport} from "./article-import";
type DraftRpc=(name:"zagraj_seo_bot_insert",args:{p_slug:string;p_data:Record<string,unknown>})=>PromiseLike<{data:unknown;error:{message:string}|null}>;
/** Use a dedicated authenticated editorial identity, never an owner or service-role key. */
export function createArticleDraftStore(rpc:DraftRpc):DraftStore{
 return {async insertNew(input){
  const article=parseArticleImport(JSON.stringify(input));
  const {slug,...data}=article;
  const result=await rpc("zagraj_seo_bot_insert",{p_slug:slug,p_data:data});
  if(result.error)throw Error(result.error.message.includes("ARTICLE_REVISION_CONFLICT")?"ARTICLE_ALREADY_EXISTS":"DRAFT_SAVE_FAILED");
  if(result.data!==1)throw Error("UNEXPECTED_DRAFT_REVISION");
  return {revision:1};
 }};
}
