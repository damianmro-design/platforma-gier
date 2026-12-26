import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

export type Friend = { other_id: string; display_name: string; avatar: string | null };

export async function getFriends(): Promise<Friend[]> {
  const { data, error } = await createPartyPlayAuthClient().rpc("zagraj_friend_list", { p_limit: 100, p_offset: 0 });
  if (error) throw new Error("Nie udało się pobrać znajomych.");
  return ((data ?? []) as (Friend & { relationship: string })[]).filter((row) => row.relationship === "friend");
}

/** Znajomi, którzy pokazują swoją aktywność i są teraz na stronie. null = funkcji nie ma jeszcze w bazie. */
export async function getFriendsOnline(): Promise<Set<string> | null> {
  const { data, error } = await createPartyPlayAuthClient().rpc("zagraj_friends_online");
  return error ? null : new Set(((data ?? []) as { user_id: string }[]).map((row) => row.user_id));
}
