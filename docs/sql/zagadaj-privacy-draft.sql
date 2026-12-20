-- REVIEW ONLY. Apply after foundation and operations in isolated test DB.
begin;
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
commit;
-- Default opt-in: no incoming messages until everyone is selected.
-- Pending: moderator review RPC, evidence retention, friend mode, open throttling,
-- search opt-in, authorization and concurrency tests. Existing conversation IDs
-- may remain visible when privacy changes; sending is still denied.
