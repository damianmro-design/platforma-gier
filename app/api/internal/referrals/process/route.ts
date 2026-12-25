import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
 if(process.env.ZAGRAJ_REFERRAL_WORKER_ENABLED!=="1"||process.env.NEXT_PUBLIC_ZAGADAJ_DEMO==="1")return reply({enabled:false},404);
 const secret=process.env.ZAGRAJ_REFERRAL_WORKER_SECRET;
 const actual=Buffer.from(request.headers.get("authorization")||"");
 const expected=Buffer.from("Bearer "+(secret||""));
 if(!secret||secret.length<32||actual.length!==expected.length||!timingSafeEqual(actual,expected))return reply({error:"Unauthorized"},401);
 const url=process.env.ZAGRAJ_REWARD_SYNC_URL,key=process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
 if(url!=="https://ggxfccvrswbnxfuavnht.supabase.co"||!key)return reply({error:"Unavailable"},503);
 try{
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.rpc("zagraj_process_referral_batch",{p_limit:25});
 if(error)return reply({error:"Worker failed"},503);
 return reply(data);
 }catch{return reply({error:"Worker failed"},503);}
}
