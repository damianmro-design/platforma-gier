import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

export type InboxItem = {
 conversation_id: string; other_id: string; display_name: string; avatar: string | null;
 last_message_id: number | null; last_body: string | null; last_at: string | null; unread_count: number;
 frame_id?: string;
};
export type ChatMessage = { id: number; conversation_id: string; sender_id: string; body: string; created_at: string; reply_to_id?: number | null };
export type ChatPlayer = { user_id: string; display_name: string; avatar: string | null };

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
 const {data,error} = await createPartyPlayAuthClient().rpc(name,args);
 if(error){
  const failure=new Error("Nie udało się wykonać operacji komunikatora.") as Error&{reason?:"denied"|"rate"|"other"};
  failure.reason=/Rate limit/i.test(error.message)?"rate":/Not allowed/i.test(error.message)?"denied":"other";
  throw failure;
 }
 return data as T;
}
export async function getInbox(offset=0):Promise<InboxItem[]> {
 const rows=await rpc<InboxItem[]>("zagadaj_inbox",{p_limit:30,p_offset:offset});
 if(!rows.length)return rows;
 const ids=[...new Set(rows.map(row=>row.other_id))];
 const frames=new Map<string,string>();
 // Only use server-authorized frame IDs; an unavailable cosmetic RPC
 // must not prevent the inbox from loading.
 try{
  const visible=await rpc<{user_id:string;frame_id:string}[]>("zagraj_visible_profile_frames",{p_users:ids});
  for(const frame of visible??[])frames.set(frame.user_id,frame.frame_id);
 }catch{/* Fall back to the classic frame. */}
 return rows.map(row=>({...row,frame_id:frames.get(row.other_id)??"classic"}));
}
export const searchPlayers = (query:string) => rpc<ChatPlayer[]>("zagadaj_search",{p_query:query.trim()});
export const openChat = (recipient:string) => rpc<string>("zagadaj_open",{p_recipient:recipient});
export const sendMessage = (conversation:string,body:string) => rpc<number>("zagadaj_send",{p_conversation:conversation,p_body:body});
export const sendReply = (conversation:string,body:string,reply:number) => rpc<number>("zagadaj_send_reply",{p_conversation:conversation,p_body:body,p_reply:reply});
export const markRead = (conversation:string,message:number) => rpc<void>("zagadaj_mark_read",{p_conversation:conversation,p_message:message});
export const setBlock = (other:string,block:boolean) => rpc<void>("zagadaj_set_block",{p_other:other,p_block:block});
export const setPrivacy = (mode:"everyone"|"none") => rpc<void>("zagadaj_set_privacy",{p_mode:mode});
export const reportMessage = (message:number,reason:"spam"|"harassment"|"threat"|"other") => rpc<void>("zagadaj_report",{p_message:message,p_reason:reason});

export async function getMessages(conversation:string,before?:number):Promise<ChatMessage[]> {
 let q=createPartyPlayAuthClient().from("zagadaj_messages").select("id,conversation_id,sender_id,body,created_at,reply_to_id").eq("conversation_id",conversation).order("id",{ascending:false}).limit(50);
 if(before!==undefined) q=q.lt("id",before);
 const {data,error}=await q;
 if(error) throw new Error("Nie udało się pobrać wiadomości.");
 return ((data??[]) as ChatMessage[]).reverse();
}

// Subscribe only to the active conversation. Treat events as invalidations,
// not trusted UI data. Caller must refetch and deduplicate on reconnect.
export function subscribeToChat(conversation:string,onRefresh:()=>void,onStatus:(status:string)=>void) {
 const client=createPartyPlayAuthClient();
 let active=true;
 const channel=client.channel("zagadaj:"+conversation+":"+crypto.randomUUID())
 .on("postgres_changes",{event:"INSERT",schema:"public",table:"zagadaj_messages",filter:"conversation_id=eq."+conversation},()=>{if(active)onRefresh();})
 .subscribe(status=>{if(!active)return;onStatus(status);if(active&&status==="SUBSCRIBED")onRefresh();});
 // Ignore delayed callbacks after switching chats or signing out. Cleanup
 // can be requested by both the authentication listener and React unmount.
 return ()=>{if(!active)return;active=false;void client.removeChannel(channel);};
}

export type ChatReaction={message_id:number;user_id:string;emoji:string};
export const getMyRewardLevel=()=>rpc<number>("zagraj_my_reward_level");
export const setReaction=(message:number,emoji:string|null)=>rpc<void>("zagadaj_set_reaction",{p_message:message,p_emoji:emoji});
export async function getReactions(ids:number[]):Promise<ChatReaction[]>{
 const rows:ChatReaction[]=[];
 for(let i=0;i<ids.length;i+=50){
  const {data,error}=await createPartyPlayAuthClient().from("zagadaj_reactions").select("message_id,user_id,emoji").in("message_id",ids.slice(i,i+50));
  if(error)throw new Error("Nie udało się pobrać reakcji.");
  rows.push(...((data??[]) as ChatReaction[]));
 }
 return rows;
}

/** Zrozumiały komunikat dla błędu wysyłki wiadomości. */
export function sendErrorMessage(error:unknown):string{
 const reason=(error as {reason?:string}|null)?.reason;
 if(reason==="denied")return "Ta osoba nie przyjmuje teraz wiadomości albo rozmowa jest zablokowana.";
 if(reason==="rate")return "Wysyłasz wiadomości za szybko. Odczekaj chwilę i spróbuj ponownie.";
 return "Nie udało się wysłać lub odświeżyć wiadomości. Sprawdź historię przed ponowieniem.";
}
