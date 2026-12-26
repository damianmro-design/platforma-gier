import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPartyPlayUserFromAccessToken } from "@/lib/partyplay-auth";
export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store"};
const reply = (data: unknown, status=200) => NextResponse.json(data,{status,headers});
async function context(request: Request) {
  if(process.env.ZAGRAJ_REFERRAL_PANEL_ENABLED!=="1" || process.env.NEXT_PUBLIC_ZAGADAJ_DEMO==="1") return {error:reply({enabled:false},404)} as const;
  const token=request.headers.get("authorization")?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
  if(!token) return {error:reply({error:"Zaloguj się."},401)} as const;
  const user=await getPartyPlayUserFromAccessToken(token);
  if(!user) return {error:reply({error:"Zaloguj się."},401)} as const;
  const url=process.env.ZAGRAJ_REWARD_SYNC_URL;
  const key=process.env.ZAGRAJ_REWARD_SYNC_SERVICE_KEY;
  if(url!=="https://ggxfccvrswbnxfuavnht.supabase.co" || !key || key.startsWith("sb_publishable_")) return {error:reply({error:"Program chwilowo niedostępny."},503)} as const;
  return {user,client:createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})} as const;
}
export async function GET(request: Request) {
  try {
    const ctx=await context(request);
    if("error" in ctx && ctx.error) return ctx.error;
    if(!ctx.client || !ctx.user) return reply({error:"Program chwilowo niedostępny."},503);
    const {data,error}=await ctx.client.rpc("zagraj_referral_dashboard",{p_user:ctx.user.id});
    if(error || !data) return reply({error:"Nie udało się pobrać poleceń."},503);
    if(!data.enabled) return reply(data);
    const notifications=await ctx.client.rpc("zagraj_referral_notifications",{p_user:ctx.user.id});
    return reply({...data,notifications:notifications.error?null:notifications.data});
  } catch {return reply({error:"Program chwilowo niedostępny."},503);}
}
export async function POST(request: Request) {
  try {
    const ctx=await context(request);
    if("error" in ctx && ctx.error) return ctx.error;
    if(!ctx.client || !ctx.user) return reply({error:"Program chwilowo niedostępny."},503);
    const body=await request.json().catch(()=>null);
    if(body?.action==="read-notification") {
      if(typeof body.id!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id)) return reply({error:"Nieprawidłowe powiadomienie."},400);
      const {data,error}=await ctx.client.rpc("zagraj_read_referral_notification",{p_user:ctx.user.id,p_referral:body.id});
      if(error) return reply({error:"Nie udało się zapisać powiadomienia."},503);
      return data===true?reply({result:"read"}):reply({error:"Nie znaleziono powiadomienia."},404);
    }
    if(typeof body?.slug!=="string" || !/^[a-z0-9-]{1,80}$/.test(body.slug)) return reply({error:"Nieprawidłowa gra."},400);
    const {data,error}=await ctx.client.rpc(body.action==="claim-starter"?"zagraj_claim_starter_game":"zagraj_redeem_game_key",{p_user:ctx.user.id,p_slug:body.slug});
    if(error) return reply({error:"Nie udało się odblokować gry."},503);
    if(data==="unlocked" || data==="already_owned") return reply({result:data});
    return reply({result:data},409);
  } catch {return reply({error:"Program chwilowo niedostępny."},503);}
}
