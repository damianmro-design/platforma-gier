-- REVIEW ONLY. Requires previous drafts.
begin;
alter table public.zagadaj_settings add column share_activity boolean not null default false;
create table public.zagadaj_activity (
 user_id uuid primary key references auth.users(id) on delete cascade,
 seen_at timestamptz not null default now()
);
create table public.zagadaj_mutes (
 user_id uuid not null references auth.users(id) on delete cascade,
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 primary key(user_id,conversation_id)
);
alter table public.zagadaj_activity enable row level security;
alter table public.zagadaj_mutes enable row level security;
revoke all on public.zagadaj_activity,public.zagadaj_mutes from public,anon,authenticated;
grant select on public.zagadaj_mutes to authenticated;
create policy zagadaj_mute_read on public.zagadaj_mutes for select to authenticated using(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create function public.zagadaj_share_activity(p_share boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_share is null then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 insert into public.zagadaj_settings(user_id,share_activity) values(me,p_share) on conflict(user_id) do update set share_activity=excluded.share_activity;
 if not p_share then delete from public.zagadaj_activity where user_id=me; end if;
end $$;
create function public.zagadaj_heartbeat() returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 if not exists(select 1 from public.zagadaj_settings where user_id=me and share_activity and contact_mode='everyone') then return; end if;
 insert into public.zagadaj_activity(user_id,seen_at) values(me,clock_timestamp()) on conflict(user_id) do update set seen_at=excluded.seen_at where zagadaj_activity.seen_at<clock_timestamp()-interval '30 seconds';
end $$;
create function public.zagadaj_is_active(p_conversation uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.zagadaj_conversations c
 join public.zagadaj_activity a on a.user_id=case when c.user_a=auth.uid() then c.user_b else c.user_a end
 join public.zagadaj_settings s on s.user_id=a.user_id
 where c.id=p_conversation and auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and s.share_activity and s.contact_mode='everyone'
 and a.seen_at>now()-interval '90 seconds'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a))))
$$;
create function public.zagadaj_set_mute(p_conversation uuid,p_mute boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_mute is null or not exists(select 1 from public.zagadaj_conversations where id=p_conversation and me in(user_a,user_b)) then raise exception 'Not allowed'; end if;
 if p_mute then insert into public.zagadaj_mutes(user_id,conversation_id) values(me,p_conversation) on conflict do nothing;
 else delete from public.zagadaj_mutes where user_id=me and conversation_id=p_conversation; end if;
end $$;
revoke all on function public.zagadaj_share_activity(boolean),public.zagadaj_heartbeat(),public.zagadaj_is_active(uuid),public.zagadaj_set_mute(uuid,boolean) from public,anon,authenticated;
grant execute on function public.zagadaj_share_activity(boolean),public.zagadaj_heartbeat(),public.zagadaj_is_active(uuid),public.zagadaj_set_mute(uuid,boolean) to authenticated;
commit;
-- Presence limited to existing conversation participants, not a verified friend graph.
-- No exact last-seen timestamp exposed. Client heartbeat, expiry cleanup, mute
-- enforcement in notification delivery, typing and authorization tests pending.
