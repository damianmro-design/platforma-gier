import "server-only";
import { createClient } from "@supabase/supabase-js";
import { PARTYPLAY_LEVELS } from "@/lib/partyplay-progress";

// Called only with a server-authenticated user and server-computed progression.
// Explicit opt-in; demo must never use production credentials or statistics.
export async function syncVerifiedRewardLevel(userId:string, level:number):Promise<number|null>{
 if(process.env.ZAGRAJ_REWARD_SYNC_ENABLED!=="1" || process.env.NEXT_PUBLIC_ZAGADAJ_DEMO==="1")return null;
 const url=process.env.ZAGRAJ_REWARD_SYNC_URL;
 const key=process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
 if(url!=="https://ggxfccvrswbnxfuavnht.supabase.co" || !key || !PARTYPLAY_LEVELS.some(x=>x.level===level))return null;
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.rpc("zagraj_sync_reward_level",{p_user:userId,p_level:level});
 if(error || typeof data!=="number")return null;
 return data;
}
