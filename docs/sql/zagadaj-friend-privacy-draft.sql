-- REVIEW ONLY; apply after friendship and privacy drafts.
begin;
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
commit;
-- Follow-up: align search, presence, typing, privacy UI and lock ordering tests.
