"use client";

import { useCallback, useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";
import { usePoll } from "@/lib/use-poll";

export const ACTIVITY_CHANGED = "zagraj-activity-changed";

/** Sygnał „jestem online” na całej stronie. Domyślnie włączony dla zalogowanych. Nie jest wysyłany, gdy gracz go ukrył. */
export default function ActivityHeartbeat() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    let turn = 0;
    const client = createPartyPlayAuthClient();
    const read = async (user: string | null) => {
      const current = ++turn;
      if (!user) return setEnabled(false);
      const { data, error } = await client.from("zagadaj_settings").select("share_activity").eq("user_id", user).maybeSingle();
      if (active && current === turn) setEnabled(!error && data?.share_activity !== false);
    };
    // Zapytanie poza wywołaniem zwrotnym: Supabase trzyma w nim blokadę sesji.
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user && !session.user.is_anonymous ? session.user.id : null;
      setTimeout(() => void read(user), 0);
    });
    const changed = (event: Event) => { turn++; setEnabled((event as CustomEvent<boolean>).detail === true); };
    window.addEventListener(ACTIVITY_CHANGED, changed);
    return () => { active = false; data.subscription.unsubscribe(); window.removeEventListener(ACTIVITY_CHANGED, changed); };
  }, []);

  const beat = useCallback(async () => {
    if (enabled) await createPartyPlayAuthClient().rpc("zagadaj_heartbeat");
  }, [enabled]);
  usePoll(beat, 45_000);
  return null;
}
