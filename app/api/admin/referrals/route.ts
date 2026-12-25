import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAdminContext } from "@/lib/zagraj-admin-server";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 try{
  if(process.env.ZAGRAJ_REFERRAL_ADMIN_ENABLED!=="1" || process.env.NEXT_PUBLIC_ZAGADAJ_DEMO==="1")return reply({enabled:false},404);
  const context=await getAdminContext(request);
  if(!context || context.access.role!=="owner")return reply({error:"Brak dostępu."},403);
  const url=process.env.ZAGRAJ_REWARD_SYNC_URL,key=process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
  if(url!=="https://ggxfccvrswbnxfuavnht.supabase.co" || !key || key.startsWith("sb_publishable_"))return reply({error:"Program chwilowo niedostępny."},503);
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.rpc("zagraj_referral_admin_summary");
  if(error || !data)return reply({error:"Nie udało się pobrać statystyk."},503);
  return reply({enabled:true,summary:data});
 }catch{return reply({error:"Program chwilowo niedostępny."},503);}
}
