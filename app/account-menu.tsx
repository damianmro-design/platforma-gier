"use client";

// preview retry

import { BellIcon, ChatIcon, TrophyIcon, UserIcon } from "@/components/nav-icons";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPartyPlayAuthClient } from "@/lib/partyplay-auth";

export default function AccountMenu() {
  const [loading, setLoading] = useState(true);
  const [identity,setIdentity]=useState<string|null>(null);
  const signedIn=Boolean(identity);
  const [unread, setUnread] = useState(0);
  const [notifications,setNotifications]=useState(0);
  const [rewardUnread,setRewardUnread]=useState(0);
  useEffect(() => {
    setUnread(0); setNotifications(0);setRewardUnread(0);
    if (!identity) return;
    let active = true;
    let seq = 0;
    const client = createPartyPlayAuthClient();
    const refresh = async () => {
      const current = ++seq;
      try {
        const {data:auth}=await client.auth.getUser();
        if(!active||current!==seq||auth.user?.id!==identity)return;
        const [{data,error}, notice, rewards] = await Promise.all([client.rpc("zagadaj_unread_count"),client.rpc("zagraj_notification_count"),client.from("zagraj_reward_unlock_events").select("unlock_level",{count:"exact",head:true}).eq("user_id",identity).is("read_at",null)]);
        if(active && current===seq)setRewardUnread(rewards.error?0:Math.max(0,rewards.count??0));
        if(active && current===seq)setNotifications(notice.error?0:Math.max(0,Number(notice.data)||0));
        if (active && current === seq) setUnread(error ? 0 : Math.max(0, Number(data) || 0));
      } catch { if (active && current === seq) {setUnread(0);setNotifications(0);setRewardUnread(0);} }
    };
    const { data: listener } = client.auth.onAuthStateChange(() => { seq++; setUnread(0); setNotifications(0);setRewardUnread(0); });
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 30000);
    const focus = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", focus);
    window.addEventListener("zagraj-notifications-changed",focus);
    document.addEventListener("visibilitychange", focus);
    return () => { active = false; clearInterval(timer); listener.subscription.unsubscribe(); window.removeEventListener("focus", focus); window.removeEventListener("zagraj-notifications-changed",focus); document.removeEventListener("visibilitychange", focus); };
  }, [identity]);

  useEffect(() => {
    const supabase = createPartyPlayAuthClient();
    let mounted = true;
    let generation=0;
    const initial=generation;

    void supabase.auth.getUser().then(({ data }) => {
      if (!mounted||generation!==initial) return;
      setIdentity(data.user&&!data.user.is_anonymous?data.user.id:null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      generation++;
      setUnread(0);setNotifications(0);setRewardUnread(0);
      setIdentity(session?.user&&!session.user.is_anonymous?session.user.id:null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const totalNotifications=notifications+rewardUnread;
  if (loading) {
    return (
      <span className="whitespace-nowrap rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-xs font-black sm:px-4 text-zinc-600">
        Konto…
      </span>
    );
  }

  if (signedIn) {
    return (
      <div className="flex flex-nowrap items-center gap-1.5 sm:flex-wrap sm:gap-2">
        <Link href="/wiadomosci" aria-label="zaGADAj, wiadomości" className="relative whitespace-nowrap rounded-xl border border-violet-300/25 bg-violet-400/10 px-2.5 py-2 text-xs font-black text-violet-100 transition hover:bg-violet-400/15 sm:px-4 sm:py-2.5"><ChatIcon /><span className="hidden sm:inline"> zaGADAj</span> {unread > 0 && <span aria-label={unread + " nieprzeczytanych wiadomości"} className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-[10px] font-black leading-none text-white ring-2 ring-[#050713] sm:static sm:ml-1 sm:inline-grid sm:h-auto sm:px-2 sm:py-0.5 sm:text-xs sm:ring-0">{unread > 99 ? "99+" : unread}</span>}</Link>
        <Link href="/powiadomienia" aria-label={"Powiadomienia, nieprzeczytane: "+totalNotifications} className="relative whitespace-nowrap rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-black text-white sm:px-3 sm:py-2.5"><BellIcon /> {totalNotifications>0&&<span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-[10px] font-black leading-none text-white ring-2 ring-[#050713] sm:static sm:ml-1 sm:inline-grid sm:h-auto sm:px-2 sm:py-0.5 sm:text-xs sm:ring-0">{totalNotifications>99?"99+":totalNotifications}</span>}</Link>
        <Link
          href="/ranking"
          aria-label="Ranking"
          className="whitespace-nowrap rounded-xl border border-amber-300/20 bg-amber-300/[.06] px-2.5 py-2 text-xs font-black sm:px-4 sm:py-2.5 text-amber-200 transition hover:bg-amber-300/[.1]"
        >
          <TrophyIcon /><span className="hidden sm:inline"> Ranking</span>
        </Link>
        <Link
          href="/profil"
          aria-label="Mój profil"
          className="relative whitespace-nowrap rounded-xl border border-violet-300/25 bg-violet-400/10 px-2.5 py-2 text-xs font-black sm:px-4 sm:py-2.5 text-violet-100 transition hover:bg-violet-400/15"
        >
          <UserIcon /><span className="hidden sm:inline"> Mój profil</span> {rewardUnread>0&&<span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-[10px] font-black leading-none text-white ring-2 ring-[#050713] sm:static sm:ml-1 sm:inline-grid sm:h-auto sm:px-2 sm:py-0.5 sm:text-xs sm:ring-0" aria-label={rewardUnread+" nowych powiadomień o nagrodach"}><span className="hidden sm:inline">🎁 </span>{rewardUnread}</span>}
        </Link>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className="whitespace-nowrap rounded-xl border border-white/12 bg-white/[.04] px-3 py-2.5 text-xs font-black sm:px-4 text-zinc-200 transition hover:bg-white/[.08]"
    >
      Zaloguj się
    </Link>
  );
}
