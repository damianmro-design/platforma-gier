-- zaGADAj: migracja produkcyjna (zestaw identyczny z testem CI 'zaGADAj isolated stack', commit e3ee4d3).
-- Tylko nowe obiekty; istniejące tabele gier i player_profiles są wyłącznie odczytywane.

-- ===== zagadaj-mvp-review-v2 =====
-- REVIEW ONLY: isolated test database, not production.

-- zagadaj-consolidated-review.sql
-- REVIEW ONLY: consolidated atomic migration for isolated test database.
-- Never apply to production before release gates pass.

-- SOURCE: docs/sql/zagadaj-foundation-draft.sql
-- REVIEW ONLY. Do not execute in production before authorization tests.
create table public.zagadaj_conversations (
 id uuid primary key default gen_random_uuid(),
 user_a uuid not null references auth.users(id) on delete cascade,
 user_b uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 check (user_a < user_b),
 unique(user_a,user_b)
);
create table public.zagadaj_messages (
 id bigint generated always as identity primary key,
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index zagadaj_messages_history on public.zagadaj_messages(conversation_id,id desc);
create index zagadaj_conversations_b on public.zagadaj_conversations(user_b);
create table public.zagadaj_blocks (
 blocker_id uuid not null references auth.users(id) on delete cascade,
 blocked_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id),
 check(blocker_id <> blocked_id)
);
create table public.zagadaj_read_state (
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 last_read_id bigint not null default 0 check(last_read_id >= 0),
 primary key(conversation_id,user_id)
);
alter table public.zagadaj_conversations enable row level security;
alter table public.zagadaj_messages enable row level security;
alter table public.zagadaj_blocks enable row level security;
alter table public.zagadaj_read_state enable row level security;
revoke all on public.zagadaj_conversations,public.zagadaj_messages,public.zagadaj_blocks,public.zagadaj_read_state from public,anon,authenticated;
grant select on public.zagadaj_conversations,public.zagadaj_messages,public.zagadaj_blocks,public.zagadaj_read_state to authenticated;
create policy zagadaj_conversation_read on public.zagadaj_conversations for select to authenticated using (
 (select auth.uid()) in (user_a,user_b) and coalesce((select auth.jwt()->>'is_anonymous'),'true') = 'false'
);
create policy zagadaj_message_read on public.zagadaj_messages for select to authenticated using (
 exists(select 1 from public.zagadaj_conversations c where c.id = conversation_id)
);
create policy zagadaj_block_read on public.zagadaj_blocks for select to authenticated using (
 blocker_id = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true') = 'false'
);
create policy zagadaj_read_state_read on public.zagadaj_read_state for select to authenticated using (
 user_id = (select auth.uid()) and exists(select 1 from public.zagadaj_conversations c where c.id = conversation_id)
);
-- Intentionally no client write grants. Server-side operations, privacy checks,
-- blocking, rate limits, reports and realtime publication require separate review.


-- SOURCE: docs/sql/zagadaj-operations-draft.sql
-- REVIEW ONLY; requires zagadaj-foundation-draft.sql. Not deployed.
create function public.zagadaj_open(p_recipient uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a uuid; b uuid; cid uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_recipient is null or me=p_recipient then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.player_profiles where user_id=p_recipient) or not exists(select 1 from public.player_profiles where user_id=me) then raise exception 'Not allowed'; end if;
 a:=least(me,p_recipient); b:=greatest(me,p_recipient);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_conversations(user_a,user_b) values(a,b) on conflict(user_a,user_b) do nothing;
 select id into cid from public.zagadaj_conversations where user_a=a and user_b=b;
 return cid;
end $$;
create function public.zagadaj_send(p_conversation uuid,p_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a uuid; b uuid; mid bigint;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then raise exception 'Not allowed'; end if;
 select user_a,user_b into a,b from public.zagadaj_conversations where id=p_conversation and me in(user_a,user_b);
 if not found then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:sender:'||me::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if (select count(*) from public.zagadaj_messages where sender_id=me and created_at > clock_timestamp()-interval '1 minute') >= 20 then raise exception 'Rate limit'; end if;
 insert into public.zagadaj_messages(conversation_id,sender_id,body) values(p_conversation,me,btrim(p_body)) returning id into mid;
 return mid;
end $$;
create index zagadaj_sender_rate on public.zagadaj_messages(sender_id,created_at desc);
create function public.zagadaj_mark_read(p_conversation uuid,p_message bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or not exists(select 1 from public.zagadaj_conversations where id=p_conversation and me in(user_a,user_b)) or not exists(select 1 from public.zagadaj_messages where id=p_message and conversation_id=p_conversation) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_read_state(conversation_id,user_id,last_read_id) values(p_conversation,me,p_message) on conflict(conversation_id,user_id) do update set last_read_id=greatest(zagadaj_read_state.last_read_id,excluded.last_read_id);
end $$;
create function public.zagadaj_set_block(p_other uuid,p_block boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_other is null or p_other=me or p_block is null then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(me,p_other)::text||':'||greatest(me,p_other)::text,0));
 if p_block then insert into public.zagadaj_blocks(blocker_id,blocked_id) values(me,p_other) on conflict do nothing;
 else delete from public.zagadaj_blocks where blocker_id=me and blocked_id=p_other; end if;
end $$;
revoke all on function public.zagadaj_open(uuid),public.zagadaj_send(uuid,text),public.zagadaj_mark_read(uuid,bigint),public.zagadaj_set_block(uuid,boolean) from public,anon,authenticated;
grant execute on function public.zagadaj_open(uuid),public.zagadaj_send(uuid,text),public.zagadaj_mark_read(uuid,bigint),public.zagadaj_set_block(uuid,boolean) to authenticated;
-- Release blockers: recipient privacy settings, conversation creation throttling,
-- reporting, realtime and multi-account authorization/concurrency tests.


-- SOURCE: docs/sql/zagadaj-privacy-draft.sql
-- REVIEW ONLY. Apply after foundation and operations in isolated test DB.
create table public.zagadaj_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 contact_mode text not null default 'none' check(contact_mode in ('everyone','none'))
);
create table public.zagadaj_reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid references auth.users(id) on delete set null,
 message_id bigint references public.zagadaj_messages(id) on delete set null,
 reported_sender uuid references auth.users(id) on delete set null,
 evidence text not null,
 reason text not null check(reason in ('spam','harassment','threat','other')),
 created_at timestamptz not null default now(),
 unique(reporter_id,message_id)
);
alter table public.zagadaj_settings enable row level security;
alter table public.zagadaj_reports enable row level security;
revoke all on public.zagadaj_settings,public.zagadaj_reports from public,anon,authenticated;
grant select on public.zagadaj_settings to authenticated;
create policy zagadaj_settings_read on public.zagadaj_settings for select to authenticated using(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
create function public.zagadaj_set_privacy(p_mode text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_mode is null or p_mode not in ('everyone','none') then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 insert into public.zagadaj_settings(user_id,contact_mode) values(me,p_mode) on conflict(user_id) do update set contact_mode=excluded.contact_mode;
end $$;
create function public.zagadaj_enforce_contact() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; a uuid; b uuid;
begin
 if TG_TABLE_NAME='zagadaj_conversations' then
  recipient:=case when new.user_a=auth.uid() then new.user_b else new.user_a end;
 else
  select user_a,user_b into a,b from public.zagadaj_conversations where id=new.conversation_id;
  recipient:=case when new.sender_id=a then b else a end;
 end if;
 if recipient is null then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||recipient::text,0));
 if not exists(select 1 from public.zagadaj_settings where user_id=recipient and contact_mode='everyone') then raise exception 'Not allowed'; end if;
 return new;
end $$;
create trigger zagadaj_contact_open before insert on public.zagadaj_conversations for each row execute function public.zagadaj_enforce_contact();
create trigger zagadaj_contact_send before insert on public.zagadaj_messages for each row execute function public.zagadaj_enforce_contact();
create function public.zagadaj_report(p_message bigint,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); m public.zagadaj_messages%rowtype;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_reason is null or p_reason not in ('spam','harassment','threat','other') then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:report:'||me::text,0));
 select msg.* into m from public.zagadaj_messages msg join public.zagadaj_conversations c on c.id=msg.conversation_id where msg.id=p_message and me in(c.user_a,c.user_b) and msg.sender_id<>me;
 if not found then raise exception 'Not allowed'; end if;
 if (select count(*) from public.zagadaj_reports where reporter_id=me and created_at>clock_timestamp()-interval '1 hour')>=10 then raise exception 'Rate limit'; end if;
 insert into public.zagadaj_reports(reporter_id,message_id,reported_sender,evidence,reason) values(me,m.id,m.sender_id,m.body,p_reason) on conflict(reporter_id,message_id) do nothing;
end $$;
revoke all on function public.zagadaj_set_privacy(text),public.zagadaj_enforce_contact(),public.zagadaj_report(bigint,text) from public,anon,authenticated;
grant execute on function public.zagadaj_set_privacy(text),public.zagadaj_report(bigint,text) to authenticated;
-- Default opt-in: no incoming messages until everyone is selected.
-- Pending: moderator review RPC, evidence retention, friend mode, open throttling,
-- search opt-in, authorization and concurrency tests. Existing conversation IDs
-- may remain visible when privacy changes; sending is still denied.


-- SOURCE: docs/sql/zagadaj-inbox-draft.sql
-- REVIEW ONLY. Requires foundation, operations and privacy drafts.
create function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid() and s.contact_mode='everyone'
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20
$$;
create function public.zagadaj_inbox(p_limit integer default 30,p_offset integer default 0)
returns table(conversation_id uuid,other_id uuid,display_name text,avatar text,last_message_id bigint,last_body text,last_at timestamptz,unread_count bigint)
language sql stable security definer set search_path='' as $$
 select c.id,other.id,coalesce(p.display_name,'Gracz'),p.avatar,m.id,m.body,m.created_at,
 (select count(*) from public.zagadaj_messages u where u.conversation_id=c.id and u.sender_id<>auth.uid() and u.id>coalesce(r.last_read_id,0))
 from public.zagadaj_conversations c
 cross join lateral (select case when c.user_a=auth.uid() then c.user_b else c.user_a end as id) other
 left join public.player_profiles p on p.user_id=other.id
 left join lateral (select z.id,z.body,z.created_at from public.zagadaj_messages z where z.conversation_id=c.id order by z.id desc limit 1) m on true
 left join public.zagadaj_read_state r on r.conversation_id=c.id and r.user_id=auth.uid()
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false' and auth.uid() in(c.user_a,c.user_b)
 order by coalesce(m.created_at,c.created_at) desc,c.id
 limit least(greatest(coalesce(p_limit,30),1),50) offset least(greatest(coalesce(p_offset,0),0),10000)
$$;
revoke all on function public.zagadaj_search(text),public.zagadaj_inbox(integer,integer) from public,anon,authenticated;
grant execute on function public.zagadaj_search(text),public.zagadaj_inbox(integer,integer) to authenticated;
-- Search requires explicit contact opt-in; no email addresses returned.
-- Pending: search throttling, cursor pagination at scale, verify avatar types,
-- authorization tests and query plans. Existing blocked conversations remain visible.


-- SOURCE: docs/sql/zagadaj-unread-draft.sql
-- REVIEW ONLY. Requires previous zaGADAj SQL drafts.
create function public.zagadaj_unread_count() returns bigint
language sql stable security definer set search_path='' as $$
 select count(*)
 from public.zagadaj_conversations c
 join public.zagadaj_messages m on m.conversation_id=c.id
 left join public.zagadaj_read_state r on r.conversation_id=c.id and r.user_id=auth.uid()
 where auth.uid() is not null
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and auth.uid() in(c.user_a,c.user_b)
 and m.sender_id<>auth.uid()
 and m.id>coalesce(r.last_read_id,0)
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a)))
$$;
revoke all on function public.zagadaj_unread_count() from public,anon,authenticated;
grant execute on function public.zagadaj_unread_count() to authenticated;
-- Count excludes blocked conversations. Align inbox behavior before release.


-- SOURCE: docs/sql/zagadaj-presence-draft.sql
-- REVIEW ONLY. Requires previous drafts.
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
-- Presence limited to existing conversation participants, not a verified friend graph.
-- No exact last-seen timestamp exposed. Client heartbeat, expiry cleanup, mute
-- enforcement in notification delivery, typing and authorization tests pending.


-- SOURCE: docs/sql/zagadaj-typing-draft.sql
-- REVIEW ONLY. Requires previous drafts.
create table public.zagadaj_typing (
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 expires_at timestamptz not null,
 primary key(conversation_id,user_id)
);
alter table public.zagadaj_typing enable row level security;
revoke all on public.zagadaj_typing from public,anon,authenticated;
create function public.zagadaj_set_typing(p_conversation uuid,p_typing boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_typing is null then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagadaj_conversations c where c.id=p_conversation and me in(c.user_a,c.user_b)) then raise exception 'Not allowed'; end if;
 if not p_typing then delete from public.zagadaj_typing where conversation_id=p_conversation and user_id=me; return; end if;
 if not exists(select 1 from public.zagadaj_settings where user_id=me and share_activity and contact_mode='everyone') then return; end if;
 if exists(select 1 from public.zagadaj_conversations c join public.zagadaj_blocks b on (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a)) where c.id=p_conversation) then return; end if;
 insert into public.zagadaj_typing values(p_conversation,me,clock_timestamp()+interval '6 seconds')
 on conflict(conversation_id,user_id) do update set expires_at=excluded.expires_at where zagadaj_typing.expires_at<clock_timestamp()+interval '4 seconds';
end $$;
create function public.zagadaj_is_typing(p_conversation uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.zagadaj_conversations c join public.zagadaj_typing t on t.conversation_id=c.id join public.zagadaj_settings s on s.user_id=t.user_id
 where c.id=p_conversation and auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and t.user_id=case when c.user_a=auth.uid() then c.user_b else c.user_a end
 and t.expires_at>now() and s.share_activity and s.contact_mode='everyone'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a))))
$$;
revoke all on function public.zagadaj_set_typing(uuid,boolean),public.zagadaj_is_typing(uuid) from public,anon,authenticated;
grant execute on function public.zagadaj_set_typing(uuid,boolean),public.zagadaj_is_typing(uuid) to authenticated;
-- No draft text stored. Expired row cleanup, abuse testing and client integration pending.


-- SOURCE: docs/sql/zagadaj-friends-draft.sql
-- REVIEW ONLY; requires foundation and privacy drafts.
create table public.zagraj_friendships(
 user_a uuid not null references auth.users(id) on delete cascade,
 user_b uuid not null references auth.users(id) on delete cascade,
 requested_by uuid not null,
 status text not null default 'pending' check(status in ('pending','accepted')),
 created_at timestamptz not null default now(),
 primary key(user_a,user_b),
 check(user_a<user_b),check(requested_by in(user_a,user_b))
);
alter table public.zagraj_friendships enable row level security;
revoke all on public.zagraj_friendships from public,anon,authenticated;
grant select on public.zagraj_friendships to authenticated;
create policy friendship_participant on public.zagraj_friendships for select to authenticated using(auth.uid() in(user_a,user_b) and coalesce(auth.jwt()->>'is_anonymous','true')='false');
create function public.zagraj_friend_action(p_other uuid,p_action text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
 if me is null or p_other is null or me=p_other or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 a:=least(me,p_other); b:=greatest(me,p_other);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend:'||a::text||':'||b::text,0));
 if p_action='remove' then delete from public.zagraj_friendships where user_a=a and user_b=b; return; end if;
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if p_action='request' then
 if not exists(select 1 from public.player_profiles where user_id=me) or not exists(select 1 from public.player_profiles where user_id=p_other) then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend-request:'||me::text,0));
 if (select count(*) from public.zagraj_friendships where requested_by=me and status='pending')>=30 then raise exception 'Too many pending requests'; end if;
 insert into public.zagraj_friendships(user_a,user_b,requested_by) values(a,b,me) on conflict do nothing;
 elsif p_action='accept' then
 update public.zagraj_friendships set status='accepted' where user_a=a and user_b=b and requested_by=p_other and status='pending';
 if not found then raise exception 'No incoming request'; end if;
 else raise exception 'Invalid action'; end if;
end $$;
revoke all on function public.zagraj_friend_action(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_friend_action(uuid,text) to authenticated;
-- Before release: durable request rate limits (including deleted requests), block synchronization,
-- opt-in discovery/request preferences, safe friend list RPC and authorization/concurrency tests.


-- SOURCE: docs/sql/zagadaj-friend-list-draft.sql
-- REVIEW ONLY; requires friendship draft.
create function public.zagraj_friend_list(p_limit integer default 50,p_offset integer default 0)
returns table(other_id uuid,display_name text,avatar text,relationship text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar,
 case when f.status='accepted' then 'friend' when f.requested_by=auth.uid() then 'outgoing' else 'incoming' end
 from public.zagraj_friendships f
 join public.player_profiles p on p.user_id=case when f.user_a=auth.uid() then f.user_b else f.user_a end
 where auth.uid() in(f.user_a,f.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((f.user_a,f.user_b),(f.user_b,f.user_a)))
 order by f.created_at desc,p.user_id
 limit least(greatest(coalesce(p_limit,50),1),100)
 offset least(greatest(coalesce(p_offset,0),0),10000)
$$;
revoke all on function public.zagraj_friend_list(integer,integer) from public,anon,authenticated;
grant execute on function public.zagraj_friend_list(integer,integer) to authenticated;


-- SOURCE: docs/sql/zagadaj-friend-privacy-draft.sql
-- REVIEW ONLY; apply after friendship and privacy drafts.
alter table public.zagadaj_settings drop constraint zagadaj_settings_contact_mode_check;
alter table public.zagadaj_settings add constraint zagadaj_settings_contact_mode_check check(contact_mode in ('everyone','friends','none'));
create or replace function public.zagadaj_set_privacy(p_mode text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_mode is null or p_mode not in ('everyone','friends','none') then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 insert into public.zagadaj_settings(user_id,contact_mode) values(me,p_mode) on conflict(user_id) do update set contact_mode=excluded.contact_mode;
end $$;
create or replace function public.zagadaj_enforce_contact() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; sender uuid; a uuid; b uuid; mode text;
begin
 if TG_TABLE_NAME='zagadaj_conversations' then
 sender:=auth.uid(); a:=new.user_a; b:=new.user_b;
 else
 sender:=new.sender_id;
 select user_a,user_b into a,b from public.zagadaj_conversations where id=new.conversation_id;
 end if;
 if sender is null or a is null or b is null or sender not in(a,b) then raise exception 'Not allowed'; end if;
 recipient:=case when sender=a then b else a end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend:'||least(a,b)::text||':'||greatest(a,b)::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||recipient::text,0));
 select contact_mode into mode from public.zagadaj_settings where user_id=recipient;
 if mode='everyone' then return new; end if;
 if mode='friends' and exists(select 1 from public.zagraj_friendships where user_a=least(a,b) and user_b=greatest(a,b) and status='accepted') then return new; end if;
 raise exception 'Not allowed';
end $$;
-- Follow-up: align search, presence, typing, privacy UI and lock ordering tests.


-- SOURCE: docs/sql/zagadaj-search-privacy-draft.sql
-- REVIEW ONLY; requires inbox, friendship and friend privacy drafts.
create or replace function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid()
 and (s.contact_mode='everyone' or (s.contact_mode='friends' and exists(
 select 1 from public.zagraj_friendships f where f.user_a=least(auth.uid(),p.user_id) and f.user_b=greatest(auth.uid(),p.user_id) and f.status='accepted')))
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20
$$;
-- Messaging discovery only; separate opt-in friend discovery is still needed.
-- Existing friends remain available via friend list even if contact is disabled.


-- SOURCE: docs/sql/zagadaj-discovery-draft.sql
-- REVIEW ONLY; apply after search privacy and friendship drafts.
alter table public.zagadaj_settings add column allow_friend_requests boolean not null default false;
create function public.zagraj_set_friend_discovery(p_allow boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or p_allow is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 insert into public.zagadaj_settings(user_id,allow_friend_requests) values(me,p_allow) on conflict(user_id) do update set allow_friend_requests=excluded.allow_friend_requests;
end $$;
create function public.zagraj_enforce_friend_request() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid;
begin
 recipient:=case when new.requested_by=new.user_a then new.user_b else new.user_a end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||recipient::text,0));
 if not exists(select 1 from public.zagadaj_settings where user_id=recipient and allow_friend_requests) then raise exception 'Not allowed'; end if;
 return new;
end $$;
create trigger zagraj_friend_request_privacy before insert on public.zagraj_friendships for each row execute function public.zagraj_enforce_friend_request();
create or replace function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid()
 and (s.allow_friend_requests or s.contact_mode='everyone' or (s.contact_mode='friends' and exists(
 select 1 from public.zagraj_friendships f where f.user_a=least(auth.uid(),p.user_id) and f.user_b=greatest(auth.uid(),p.user_id) and f.status='accepted')))
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20
$$;
revoke all on function public.zagraj_set_friend_discovery(boolean),public.zagraj_enforce_friend_request() from public,anon,authenticated;
grant execute on function public.zagraj_set_friend_discovery(boolean) to authenticated;
-- Existing pending requests remain actionable. Verify concurrent privacy changes,
-- duplicate requests, search rate limits, and UI capability hints before release.


-- SOURCE: docs/sql/zagadaj-block-friends-draft.sql
-- REVIEW ONLY; apply after friendship, typing and discovery drafts.
create or replace function public.zagadaj_set_block(p_other uuid,p_block boolean) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_other is null or p_other=me or p_block is null then raise exception 'Not allowed'; end if;
 a:=least(me,p_other); b:=greatest(me,p_other);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend:'||a::text||':'||b::text,0));
 if p_block then
 insert into public.zagadaj_blocks(blocker_id,blocked_id) values(me,p_other) on conflict do nothing;
 delete from public.zagraj_friendships where user_a=a and user_b=b;
 delete from public.zagadaj_typing where conversation_id in(select id from public.zagadaj_conversations where user_a=a and user_b=b);
 else
 delete from public.zagadaj_blocks where blocker_id=me and blocked_id=p_other;
 end if;
end $$;
create function public.zagadaj_block_list(p_limit integer default 50,p_offset integer default 0)
returns table(other_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select b.blocked_id,coalesce(p.display_name,'Gracz'),p.avatar
 from public.zagadaj_blocks b left join public.player_profiles p on p.user_id=b.blocked_id
 where b.blocker_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 order by b.blocked_id
 limit least(greatest(coalesce(p_limit,50),1),100)
 offset least(greatest(coalesce(p_offset,0),0),10000)
$$;
revoke all on function public.zagadaj_block_list(integer,integer) from public,anon,authenticated;
grant execute on function public.zagadaj_block_list(integer,integer) to authenticated;
-- Retain historical messages for participants and reporting.
-- Test lock ordering and concurrent requests, sends, typing and blocks before release.


-- SOURCE: docs/sql/zagraj-notifications-draft.sql
-- REVIEW ONLY; requires friendship and block drafts.
create table public.zagraj_notifications(
 id bigint generated always as identity primary key,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete cascade,
 kind text not null check(kind in ('friend_request','friend_accepted')),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index zagraj_notifications_recipient on public.zagraj_notifications(recipient_id,id desc);
alter table public.zagraj_notifications enable row level security;
revoke all on public.zagraj_notifications from public,anon,authenticated;
grant select on public.zagraj_notifications to authenticated;
create policy notification_owner on public.zagraj_notifications for select to authenticated using(recipient_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false');
create function public.zagraj_notify_friend() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; actor uuid; event_kind text;
begin
 if TG_OP='INSERT' then
 actor:=new.requested_by; recipient:=case when actor=new.user_a then new.user_b else new.user_a end; event_kind:='friend_request';
 elsif old.status='pending' and new.status='accepted' then
 recipient:=new.requested_by; actor:=case when recipient=new.user_a then new.user_b else new.user_a end; event_kind:='friend_accepted';
 else return new; end if;
 insert into public.zagraj_notifications(recipient_id,actor_id,kind) values(recipient,actor,event_kind);
 return new;
end $$;
create trigger zagraj_friend_notification after insert or update of status on public.zagraj_friendships for each row execute function public.zagraj_notify_friend();
create function public.zagraj_notification_read(p_id bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 update public.zagraj_notifications set read_at=coalesce(read_at,now()) where id=p_id and recipient_id=auth.uid();
end $$;
revoke all on function public.zagraj_notify_friend(),public.zagraj_notification_read(bigint) from public,anon,authenticated;
grant execute on function public.zagraj_notification_read(bigint) to authenticated;
-- Release gates: durable friendship request rate limit, suppress stale/blocked
-- notifications, retention, actor display RPC, unread count, UI and authorization tests.
-- Future game/XP/badge producers must be server-authorized; no generic client insert.


-- SOURCE: docs/sql/zagraj-notification-list-draft.sql
-- REVIEW ONLY; requires notifications and block drafts.
create function public.zagraj_notification_list(p_before bigint default null,p_limit integer default 30)
returns table(id bigint,kind text,actor_name text,created_at timestamptz,read_at timestamptz)
language sql stable security definer set search_path='' as $$
 select n.id,n.kind,coalesce(p.display_name,'Gracz'),n.created_at,n.read_at
 from public.zagraj_notifications n left join public.player_profiles p on p.user_id=n.actor_id
 where n.recipient_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and (p_before is null or n.id<p_before)
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((n.recipient_id,n.actor_id),(n.actor_id,n.recipient_id)))
 and (n.kind<>'friend_request' or exists(select 1 from public.zagraj_friendships f where f.user_a=least(n.recipient_id,n.actor_id) and f.user_b=greatest(n.recipient_id,n.actor_id) and f.status='pending' and f.requested_by=n.actor_id))
 order by n.id desc limit least(greatest(coalesce(p_limit,30),1),50)
$$;
create function public.zagraj_notification_count() returns bigint language sql stable security definer set search_path='' as $$
 select count(*) from public.zagraj_notifications n
 where n.recipient_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false' and n.read_at is null
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((n.recipient_id,n.actor_id),(n.actor_id,n.recipient_id)))
 and (n.kind<>'friend_request' or exists(select 1 from public.zagraj_friendships f where f.user_a=least(n.recipient_id,n.actor_id) and f.user_b=greatest(n.recipient_id,n.actor_id) and f.status='pending' and f.requested_by=n.actor_id))
$$;
create function public.zagraj_notification_read_all(p_through bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_through is null then raise exception 'Not allowed'; end if;
 update public.zagraj_notifications set read_at=now() where recipient_id=auth.uid() and read_at is null and id<=p_through;
end $$;
revoke select on public.zagraj_notifications from authenticated;
revoke all on function public.zagraj_notification_list(bigint,integer),public.zagraj_notification_count(),public.zagraj_notification_read_all(bigint) from public,anon,authenticated;
grant execute on function public.zagraj_notification_list(bigint,integer),public.zagraj_notification_count(),public.zagraj_notification_read_all(bigint) to authenticated;
-- Test stale request re-creation, retention, count/feed parity and authorization.


-- SOURCE: docs/sql/zagraj-notification-preferences-draft.sql
-- REVIEW ONLY; apply after notification foundation and list drafts.
create table public.zagraj_notification_preferences(
 user_id uuid primary key references auth.users(id) on delete cascade,
 friendship boolean not null default true
);
alter table public.zagraj_notification_preferences enable row level security;
revoke all on public.zagraj_notification_preferences from public,anon,authenticated;
grant select on public.zagraj_notification_preferences to authenticated;
create policy notification_preferences_owner on public.zagraj_notification_preferences for select to authenticated using(user_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false');
create function public.zagraj_set_notification_preferences(p_friendship boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or p_friendship is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj:notice-pref:'||me::text,0));
 insert into public.zagraj_notification_preferences(user_id,friendship) values(me,p_friendship) on conflict(user_id) do update set friendship=excluded.friendship;
end $$;
create function public.zagraj_filter_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj:notice-pref:'||new.recipient_id::text,0));
 if new.kind in ('friend_request','friend_accepted') and exists(select 1 from public.zagraj_notification_preferences where user_id=new.recipient_id and not friendship) then return null; end if;
 return new;
end $$;
create trigger zagraj_notification_preference before insert on public.zagraj_notifications for each row execute function public.zagraj_filter_notification();
revoke all on function public.zagraj_set_notification_preferences(boolean),public.zagraj_filter_notification() from public,anon,authenticated;
grant execute on function public.zagraj_set_notification_preferences(boolean) to authenticated;
-- Only implemented categories are exposed. Existing notices and pending requests
-- are retained when preference is disabled. Test concurrent updates and producers.


-- SOURCE: docs/sql/zagadaj-muted-unread-draft.sql
-- REVIEW ONLY; requires unread and presence drafts.
create or replace function public.zagadaj_unread_count() returns bigint
language sql stable security definer set search_path='' as $$
 select count(*)
 from public.zagadaj_messages m
 join public.zagadaj_conversations c on c.id=m.conversation_id
 left join public.zagadaj_read_state r on r.conversation_id=c.id and r.user_id=auth.uid()
 where auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and m.sender_id<>auth.uid() and m.id>coalesce(r.last_read_id,0)
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a)))
 and not exists(select 1 from public.zagadaj_mutes t where t.user_id=auth.uid() and t.conversation_id=c.id)
$$;
revoke all on function public.zagadaj_unread_count() from public,anon,authenticated;
grant execute on function public.zagadaj_unread_count() to authenticated;
-- Muting suppresses the navigation badge, not message delivery or inbox history.
-- Do not duplicate message events in the general notification feed.
-- Verify badge/inbox semantics, mark-read races and account switching before release.




-- zagadaj-rate-limit-review.sql
-- REVIEW ONLY; apply after consolidated review migration.
create table public.zagadaj_rate_events(
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('friend_request','conversation')),
 created_at timestamptz not null default clock_timestamp()
);
create index zagadaj_rate_events_lookup on public.zagadaj_rate_events(user_id,kind,created_at);
alter table public.zagadaj_rate_events enable row level security;
revoke all on public.zagadaj_rate_events from public,anon,authenticated;
create function public.zagadaj_limit_creation() returns trigger language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); k text; maximum integer;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if TG_TABLE_NAME='zagraj_friendships' then
 k:='friend_request'; maximum:=20;
 if new.requested_by<>me then raise exception 'Not allowed'; end if;
 else
 k:='conversation'; maximum:=30;
 if me not in(new.user_a,new.user_b) then raise exception 'Not allowed'; end if;
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:rate:'||k||':'||me::text,0));
 if (select count(*) from public.zagadaj_rate_events where user_id=me and kind=k and created_at>clock_timestamp()-interval '1 hour')>=maximum then raise exception 'Rate limit'; end if;
 insert into public.zagadaj_rate_events(user_id,kind) values(me,k);
 return new;
end $$;
create trigger zagadaj_limit_friend after insert on public.zagraj_friendships for each row execute function public.zagadaj_limit_creation();
create trigger zagadaj_limit_chat after insert on public.zagadaj_conversations for each row execute function public.zagadaj_limit_creation();
revoke all on function public.zagadaj_limit_creation() from public,anon,authenticated;
-- Successful creations only; deleted friendships do not reset quota.
-- Add scheduled retention cleanup and search/failed-attempt throttling before launch.


-- zagadaj-search-rate-review.sql
-- REVIEW ONLY; apply after rate-limit review.
alter table public.zagadaj_rate_events drop constraint zagadaj_rate_events_kind_check;
alter table public.zagadaj_rate_events add constraint zagadaj_rate_events_kind_check check(kind in ('friend_request','conversation','search'));
create or replace function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language plpgsql volatile security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if p_query is null or char_length(btrim(p_query)) not between 3 and 80 then return; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:rate:search:'||me::text,0));
 if (select count(*) from public.zagadaj_rate_events e where e.user_id=me and e.kind='search' and e.created_at>clock_timestamp()-interval '1 minute')>=30 then raise exception 'Rate limit'; end if;
 if (select count(*) from public.zagadaj_rate_events e where e.user_id=me and e.kind='search' and e.created_at>clock_timestamp()-interval '1 hour')>=200 then raise exception 'Rate limit'; end if;
 insert into public.zagadaj_rate_events(user_id,kind) values(me,'search');
 return query select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid()
 and (s.allow_friend_requests or s.contact_mode='everyone' or (s.contact_mode='friends' and exists(
 select 1 from public.zagraj_friendships f where f.user_a=least(auth.uid(),p.user_id) and f.user_b=greatest(auth.uid(),p.user_id) and f.status='accepted')))
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20;
end $$;
revoke all on function public.zagadaj_search(text) from public,anon,authenticated;
grant execute on function public.zagadaj_search(text) to authenticated;
-- Limits apply to committed valid searches, including zero results.
-- Distributed scraping and failed requests require additional gateway controls.


-- zagadaj-maintenance-review.sql
-- REVIEW ONLY; apply after consolidated and rate-limit review migrations.
create index zagadaj_rate_events_expiry on public.zagadaj_rate_events(created_at);
create index zagadaj_typing_expiry on public.zagadaj_typing(expires_at);
create index zagadaj_activity_expiry on public.zagadaj_activity(seen_at);
create function public.zagadaj_cleanup_ephemeral() returns jsonb
language plpgsql security invoker set search_path='' as $$
declare rates integer; typing integer; activity integer;
begin
 delete from public.zagadaj_rate_events where ctid in(select ctid from public.zagadaj_rate_events where created_at<clock_timestamp()-interval '24 hours' limit 10000 for update skip locked);
 get diagnostics rates=row_count;
 delete from public.zagadaj_typing where ctid in(select ctid from public.zagadaj_typing where expires_at<clock_timestamp()-interval '1 hour' limit 10000 for update skip locked);
 get diagnostics typing=row_count;
 delete from public.zagadaj_activity where ctid in(select ctid from public.zagadaj_activity where seen_at<clock_timestamp()-interval '24 hours' limit 10000 for update skip locked);
 get diagnostics activity=row_count;
 return jsonb_build_object('rate_events',rates,'typing',typing,'activity',activity);
end $$;
revoke all on function public.zagadaj_cleanup_ephemeral() from public,anon,authenticated,service_role;
-- Owner-only manual invocation in isolated DB. Schedule hourly only after
-- verifying pg_cron availability, job owner, retention and execution plans.
-- Never delete messages, reports, friendships, settings or notifications here.


-- zagraj-notification-lifecycle-review.sql
-- REVIEW ONLY; apply after consolidated review.
create function public.zagraj_clear_friend_notices() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='DELETE' then
 delete from public.zagraj_notifications n
 where (n.recipient_id,n.actor_id) in ((old.user_a,old.user_b),(old.user_b,old.user_a))
 and n.kind in ('friend_request','friend_accepted');
 return old;
 end if;
 if old.status='pending' and new.status='accepted' then
 delete from public.zagraj_notifications n
 where n.recipient_id=case when new.requested_by=new.user_a then new.user_b else new.user_a end
 and n.actor_id=new.requested_by and n.kind='friend_request';
 end if;
 return new;
end $$;
create trigger zagraj_clear_friend_notices after delete or update of status on public.zagraj_friendships
for each row execute function public.zagraj_clear_friend_notices();
revoke all on function public.zagraj_clear_friend_notices() from public,anon,authenticated;
-- Block operation deletes friendship, invoking this cleanup.
-- Acceptance notification is retained; new requests create new notices.
-- Verify trigger ordering and concurrent changes in isolated database.

-- ===== zagadaj-rls-performance-review =====
alter policy friendship_participant on public.zagraj_friendships using (((select auth.uid())=user_a or (select auth.uid())=user_b) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
alter policy notification_owner on public.zagraj_notifications using (recipient_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
alter policy notification_preferences_owner on public.zagraj_notification_preferences using (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');

-- ===== zagadaj-fk-indexes-review =====
create index if not exists zagadaj_blocks_blocked_id_fk_idx on public.zagadaj_blocks (blocked_id);
create index if not exists zagadaj_mutes_conversation_id_fk_idx on public.zagadaj_mutes (conversation_id);
create index if not exists zagadaj_read_state_user_id_fk_idx on public.zagadaj_read_state (user_id);
create index if not exists zagadaj_reports_message_id_fk_idx on public.zagadaj_reports (message_id);
create index if not exists zagadaj_reports_reported_sender_fk_idx on public.zagadaj_reports (reported_sender);
create index if not exists zagadaj_typing_user_id_fk_idx on public.zagadaj_typing (user_id);
create index if not exists zagraj_friendships_user_b_fk_idx on public.zagraj_friendships (user_b);
create index if not exists zagraj_notifications_actor_id_fk_idx on public.zagraj_notifications (actor_id);

-- ===== zagadaj-rate-primary-key-review =====
alter table public.zagadaj_rate_events add column id bigint generated always as identity primary key;

-- ===== zagadaj-replies-review =====
-- Review only: apply after MVP and performance migrations.

alter table public.zagadaj_messages add column reply_to_id bigint;
alter table public.zagadaj_messages add constraint zagadaj_message_conversation_id_unique unique(conversation_id,id);
alter table public.zagadaj_messages add constraint zagadaj_reply_same_conversation foreign key(conversation_id,reply_to_id) references public.zagadaj_messages(conversation_id,id) on delete set null (reply_to_id);
create index zagadaj_reply_lookup on public.zagadaj_messages(conversation_id,reply_to_id) where reply_to_id is not null;
create function public.zagadaj_send_reply(p_conversation uuid,p_body text,p_reply bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a uuid; b uuid; mid bigint;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then raise exception 'Not allowed'; end if;
 select user_a,user_b into a,b from public.zagadaj_conversations where id=p_conversation and me in(user_a,user_b);
 if not found then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:sender:'||me::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if (select count(*) from public.zagadaj_messages where sender_id=me and created_at > clock_timestamp()-interval '1 minute') >= 20 then raise exception 'Rate limit'; end if;
 if p_reply is null or not exists(select 1 from public.zagadaj_messages where id=p_reply and conversation_id=p_conversation) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_messages(conversation_id,sender_id,body,reply_to_id) values(p_conversation,me,btrim(p_body),p_reply) returning id into mid;
 return mid;
end $$;

revoke all on function public.zagadaj_send_reply(uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.zagadaj_send_reply(uuid,text,bigint) to authenticated;

-- ===== zagadaj-reactions-review =====
-- Review only. Game-themed reaction catalog, one reaction per player/message.

-- Only a trusted progression synchronizer may write verified unlock levels.
-- Until synchronization is implemented, all accounts have level 1 access.
create table public.zagraj_reward_levels (
 user_id uuid primary key references auth.users(id) on delete cascade,
 verified_level integer not null check(verified_level between 1 and 15)
);
alter table public.zagraj_reward_levels enable row level security;
revoke all on public.zagraj_reward_levels from public,anon,authenticated;
create table public.zagraj_reaction_catalog (
 emoji text primary key,
 unlock_level integer not null check(unlock_level between 1 and 15)
);
insert into public.zagraj_reaction_catalog(emoji,unlock_level) values ('🎮',1),('😂',1),('🔥',1),('🎯',1),('🏆',2),('🤯',3),('🎲',4),('🤡',5),('💀',6),('🧠',7),('🃏',8),('⏱️',9),('💰',10),('🎤',11),('⚡',12),('👀',13),('🧨',14),('👑',15);
alter table public.zagraj_reaction_catalog enable row level security;
revoke all on public.zagraj_reaction_catalog from public,anon,authenticated;
grant select on public.zagraj_reaction_catalog to authenticated;
create policy zagraj_reaction_catalog_read on public.zagraj_reaction_catalog for select to authenticated using (coalesce((select auth.jwt())->>'is_anonymous','true')='false');
create table public.zagadaj_reactions (
 message_id bigint not null references public.zagadaj_messages(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 emoji text not null references public.zagraj_reaction_catalog(emoji),
 primary key(message_id,user_id)
);
create index zagadaj_reactions_user_idx on public.zagadaj_reactions(user_id);
alter table public.zagadaj_reactions enable row level security;
revoke all on public.zagadaj_reactions from public,anon,authenticated;
grant select on public.zagadaj_reactions to authenticated;
create policy zagadaj_reactions_participant on public.zagadaj_reactions for select to authenticated using (
 coalesce((select auth.jwt())->>'is_anonymous','true')='false'
 and exists(select 1 from public.zagadaj_messages m where m.id=message_id)
);
create function public.zagadaj_set_reaction(p_message bigint,p_emoji text) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if p_emoji is not null and not exists(select 1 from public.zagraj_reaction_catalog c where c.emoji=p_emoji and c.unlock_level<=coalesce((select verified_level from public.zagraj_reward_levels where user_id=me),1)) then raise exception 'Not allowed'; end if;
 select c.user_a,c.user_b into a,b from public.zagadaj_messages m join public.zagadaj_conversations c on c.id=m.conversation_id where m.id=p_message and me in(c.user_a,c.user_b);
 if not found then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if p_emoji is null then delete from public.zagadaj_reactions where message_id=p_message and user_id=me; return; end if;
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagadaj_settings s where s.user_id=case when me=a then b else a end and (s.contact_mode='everyone' or (s.contact_mode='friends' and exists(select 1 from public.zagraj_friendships f where f.user_a=a and f.user_b=b and f.status='accepted')))) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_reactions(message_id,user_id,emoji) values(p_message,me,p_emoji)
 on conflict(message_id,user_id) do update set emoji=excluded.emoji where zagadaj_reactions.emoji is distinct from excluded.emoji;
end $$;
revoke all on function public.zagadaj_set_reaction(bigint,text) from public,anon,authenticated;
grant execute on function public.zagadaj_set_reaction(bigint,text) to authenticated;

-- ===== zagraj-reward-sync-review =====
-- Review only. Trusted server synchronization, never callable by a player.

create function public.zagraj_sync_reward_level(p_user uuid,p_level integer) returns integer
language plpgsql security definer set search_path='' as $$
declare result integer;
begin
 if p_user is null or p_level is null or p_level not between 1 and 15 then raise exception 'Invalid reward level'; end if;
 insert into public.zagraj_reward_levels(user_id,verified_level) values(p_user,p_level)
 on conflict(user_id) do update set verified_level=greatest(zagraj_reward_levels.verified_level,excluded.verified_level)
 returning verified_level into result;
 return result;
end $$;
revoke all on function public.zagraj_sync_reward_level(uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.zagraj_sync_reward_level(uuid,integer) to service_role;
create function public.zagraj_my_reward_level() returns integer
language sql stable security definer set search_path='' as $$
 select case when auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 then coalesce((select verified_level from public.zagraj_reward_levels where user_id=auth.uid()),1) else null end
$$;
revoke all on function public.zagraj_my_reward_level() from public,anon,authenticated;
grant execute on function public.zagraj_my_reward_level() to authenticated;

-- ===== zagraj-reward-unlock-events-review =====
create table public.zagraj_reward_unlock_events (
 user_id uuid not null references auth.users(id) on delete cascade,
 unlock_level integer not null check(unlock_level between 2 and 15),
 created_at timestamptz not null default now(),
 read_at timestamptz,
 primary key(user_id,unlock_level)
);
alter table public.zagraj_reward_unlock_events enable row level security;
revoke all on public.zagraj_reward_unlock_events from public,anon,authenticated;
grant select on public.zagraj_reward_unlock_events to authenticated;
create policy reward_events_owner on public.zagraj_reward_unlock_events for select to authenticated using(user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','true')='false');
create function public.zagraj_record_reward_unlocks() returns trigger language plpgsql security definer set search_path='' as $$
declare previous_level integer:=1;
begin
 if tg_op='UPDATE' then previous_level:=old.verified_level; end if;
 insert into public.zagraj_reward_unlock_events(user_id,unlock_level)
 select new.user_id,l from pg_catalog.generate_series(previous_level+1,new.verified_level) as l
 on conflict do nothing;
 return new;
end $$;
revoke all on function public.zagraj_record_reward_unlocks() from public,anon,authenticated;
create trigger zagraj_record_reward_unlocks after insert or update of verified_level on public.zagraj_reward_levels for each row execute function public.zagraj_record_reward_unlocks();
create function public.zagraj_read_reward_unlock(p_level integer) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 update public.zagraj_reward_unlock_events set read_at=now() where user_id=auth.uid() and unlock_level=p_level and read_at is null;
end $$;
revoke all on function public.zagraj_read_reward_unlock(integer) from public,anon,authenticated;
grant execute on function public.zagraj_read_reward_unlock(integer) to authenticated;

-- ===== zagraj-profile-frames-review =====
create table public.zagraj_profile_frame_catalog(id text primary key,unlock_level integer not null check(unlock_level between 1 and 15));
insert into public.zagraj_profile_frame_catalog values ('classic',1),('neon',3),('fire',5),('electric',7),('gold',10),('legendary',15);
alter table public.zagraj_profile_frame_catalog enable row level security;
revoke all on public.zagraj_profile_frame_catalog from public,anon,authenticated;
create table public.zagraj_profile_frame_selection(user_id uuid primary key references auth.users(id) on delete cascade,frame_id text not null references public.zagraj_profile_frame_catalog(id));
alter table public.zagraj_profile_frame_selection enable row level security;
revoke all on public.zagraj_profile_frame_selection from public,anon,authenticated;
grant select on public.zagraj_profile_frame_selection to authenticated;
create policy own_frame_selection on public.zagraj_profile_frame_selection for select to authenticated using(user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','true')='false');
create function public.zagraj_select_profile_frame(p_frame text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagraj_profile_frame_catalog c where c.id=p_frame and c.unlock_level<=coalesce((select verified_level from public.zagraj_reward_levels where user_id=me),1)) then raise exception 'Not allowed'; end if;
 insert into public.zagraj_profile_frame_selection(user_id,frame_id) values(me,p_frame) on conflict(user_id) do update set frame_id=excluded.frame_id;
end $$;
revoke all on function public.zagraj_select_profile_frame(text) from public,anon,authenticated;
grant execute on function public.zagraj_select_profile_frame(text) to authenticated;

-- ===== zagraj-visible-frames-review =====
create function public.zagraj_visible_profile_frame(p_other uuid) returns text language sql stable security definer set search_path='' as $$
 select coalesce((select s.frame_id from public.zagraj_profile_frame_selection s
 join public.zagraj_profile_frame_catalog c on c.id=s.frame_id
 left join public.zagraj_reward_levels l on l.user_id=s.user_id
 where s.user_id=p_other and c.unlock_level<=coalesce(l.verified_level,1)
 and auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and (p_other=auth.uid() or (
 not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p_other) or (b.blocker_id=p_other and b.blocked_id=auth.uid()))
 and exists(select 1 from public.zagraj_friendships f where f.status='accepted' and ((f.user_a=auth.uid() and f.user_b=p_other) or (f.user_b=auth.uid() and f.user_a=p_other)))
 ))),'classic')
$$;
revoke all on function public.zagraj_visible_profile_frame(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_visible_profile_frame(uuid) to authenticated;

-- ===== zagraj-visible-frames-batch-review =====
create function public.zagraj_visible_profile_frames(p_users uuid[]) returns table(user_id uuid,frame_id text) language sql stable security definer set search_path='' as $$
 select u.id,public.zagraj_visible_profile_frame(u.id)
 from (select distinct x.id from pg_catalog.unnest(p_users) as x(id) where x.id is not null limit 50) u
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and pg_catalog.cardinality(p_users)<=50
$$;
revoke all on function public.zagraj_visible_profile_frames(uuid[]) from public,anon,authenticated;
grant execute on function public.zagraj_visible_profile_frames(uuid[]) to authenticated;

-- ===== zagraj-ranking-frames-review =====
-- Review only: explicit opt-in for ranking cosmetics, separate from friend visibility.
alter table public.zagraj_profile_frame_selection add column show_in_ranking boolean not null default false;
create function public.zagraj_set_ranking_frame_visibility(p_show boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_show is null then raise exception 'Not allowed'; end if;
 insert into public.zagraj_profile_frame_selection(user_id,frame_id,show_in_ranking) values(auth.uid(),'classic',p_show)
 on conflict(user_id) do update set show_in_ranking=excluded.show_in_ranking;
end $$;
revoke all on function public.zagraj_set_ranking_frame_visibility(boolean) from public,anon,authenticated;
grant execute on function public.zagraj_set_ranking_frame_visibility(boolean) to authenticated;
create function public.zagraj_ranking_frames(p_keys text[]) returns table(ranking_key text,frame_id text) language sql stable security definer set search_path='' as $$
 select pg_catalog.md5(s.user_id::text||':partyplay-ranking-v1'),s.frame_id
 from public.zagraj_profile_frame_selection s
 join public.zagraj_profile_frame_catalog c on c.id=s.frame_id
 left join public.zagraj_reward_levels l on l.user_id=s.user_id
 join auth.users u on u.id=s.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and pg_catalog.cardinality(p_keys)<=51
 and pg_catalog.md5(s.user_id::text||':partyplay-ranking-v1')=any(p_keys)
 and coalesce(u.is_anonymous,false)=false and u.deleted_at is null
 and c.unlock_level<=coalesce(l.verified_level,1)
 and (s.user_id=auth.uid() or (s.show_in_ranking and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=s.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=s.user_id))))
$$;
revoke all on function public.zagraj_ranking_frames(text[]) from public,anon,authenticated;
grant execute on function public.zagraj_ranking_frames(text[]) to authenticated;

-- ===== zagadaj-realtime-review =====
-- REVIEW ONLY: apply after MVP migration in isolated Supabase environment.

do $$
begin
 if not exists(select 1 from pg_publication where pubname='supabase_realtime') then
   raise exception 'Supabase Realtime publication missing; verify environment';
 end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='zagadaj_messages') then
   alter publication supabase_realtime add table public.zagadaj_messages;
 end if;
end $$;

-- Only messages are published by this migration. Existing participant SELECT RLS
-- remains mandatory. Verify authenticated participant and unrelated subscriber
-- delivery using real Supabase JWTs before release. Never expose service role keys.

-- ===== sprzątanie danych krótkotrwałych (limity, "pisze…", aktywność) co godzinę =====
select cron.schedule('zagadaj-cleanup-ephemeral', '17 * * * *', 'select public.zagadaj_cleanup_ephemeral()');
