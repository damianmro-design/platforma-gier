import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { CustomPhrases } from "@/lib/wlasne-hasla";
import { cleanTmPack, type TmPackKey } from "@/lib/tylko-my-packs";

function getClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://glcjetxskjnlbeegirln.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_Zv_I8mghmQSYPzdit-lzvA_TrUcdkZ8",
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}

/** Zapisuje własne hasła w pokoju Zakręconego Hasła. Tylko przed startem i tylko z tokenem prowadzącego. */
export async function setZhRoomPhrases(code: string, hostToken: string, custom: CustomPhrases) {
  const { data, error } = await getClient().rpc("configure_zh_room_phrases", {
    p_code: code, p_host_token: hostToken, p_topic: custom.topic, p_phrases: custom.phrases,
  });
  if (error || data !== true) throw new Error("Nie udało się zapisać własnych haseł.");
}

export async function setTmRoomPack(code: string, hostToken: string, pack: TmPackKey) {
  const { data, error } = await getClient().rpc("configure_tm_room", { p_code: code, p_host_token: hostToken, p_pack: pack });
  if (error || data !== true) throw new Error("Nie udało się wybrać paczki pytań.");
}

/**
 * Zanim baza dostanie paczki (supabase/tylko-my-paczki.sql), funkcji nie ma i gramy klasyczną.
 * Innego błędu nie ukrywamy, żeby w trwającej grze pytania nie podmieniły się po cichu.
 */
export async function getTmRoomPack(code: string): Promise<TmPackKey> {
  const { data, error } = await getClient().rpc("get_tm_room_pack", { p_code: code });
  if (error?.code === "PGRST202") return "klasyczna";
  if (error) throw new Error(error.message);
  return cleanTmPack(data);
}
