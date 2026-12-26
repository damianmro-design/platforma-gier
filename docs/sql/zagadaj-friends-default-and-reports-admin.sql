-- zaGADAj: domyślnie piszą znajomi + lista zgłoszeń dla administratora.
-- Baza: ggxfccvrswbnxfuavnht (auth/katalog).

-- 1. Domyślnie „Tylko znajomi” (wcześniej brak ustawienia = „Nikt”, więc nawet znajomi nie mogli zacząć rozmowy).
alter table public.zagadaj_settings alter column contact_mode set default 'friends';

create or replace function public.zagadaj_enforce_contact()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
 if TG_TABLE_NAME='zagadaj_conversations' then
 if exists(select 1 from public.zagadaj_conversations where user_a=a and user_b=b) then return new; end if;
 else
 if exists(select 1 from public.zagadaj_messages m where m.conversation_id=new.conversation_id and m.sender_id=recipient) then return new; end if;
 end if;
 select contact_mode into mode from public.zagadaj_settings where user_id=recipient;
 mode:=coalesce(mode,'friends');
 if mode='everyone' then return new; end if;
 if mode='friends' and exists(select 1 from public.zagraj_friendships where user_a=least(a,b) and user_b=greatest(a,b) and status='accepted') then return new; end if;
 raise exception 'Not allowed';
end $function$;

-- 2. Obsługa zgłoszeń przez administratora.
alter table public.zagadaj_reports
  add column if not exists resolved_at timestamptz,
  add column if not exists resolved_by uuid,
  add column if not exists resolution text;

create or replace function public.zagraj_admin_reports(p_include_resolved boolean default false)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare m public.zagraj_admin_members%rowtype;
begin
 select * into m from public.zagraj_admin_members where user_id=auth.uid() and active=true;
 if m.user_id is null or not (m.role='owner' or 'moderation'=any(m.permissions)) then
   raise exception 'ADMIN_FORBIDDEN' using errcode='42501';
 end if;
 return jsonb_build_object(
  'openCount',(select count(*) from public.zagadaj_reports where resolved_at is null),
  'reports',(select coalesce(jsonb_agg(row_to_json(x) order by x."createdAt" desc),'[]'::jsonb) from (
    select r.id, r.created_at "createdAt", r.reason, r.evidence,
      r.reporter_id "reporterId",
      coalesce(nullif(btrim(p1.display_name),''),'Gracz') "reporterName",
      r.reported_sender "reportedId",
      coalesce(nullif(btrim(p2.display_name),''),'Gracz') "reportedName",
      (select count(*) from public.zagadaj_reports r2 where r2.reported_sender=r.reported_sender) "reportedTotal",
      r.resolved_at "resolvedAt", r.resolution
    from public.zagadaj_reports r
    left join public.player_profiles p1 on p1.user_id=r.reporter_id
    left join public.player_profiles p2 on p2.user_id=r.reported_sender
    where p_include_resolved or r.resolved_at is null
    order by r.created_at desc
    limit 200) x)
 );
end $function$;

create or replace function public.zagraj_admin_resolve_report(p_id uuid, p_resolution text)
 returns boolean
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare m public.zagraj_admin_members%rowtype;
begin
 select * into m from public.zagraj_admin_members where user_id=auth.uid() and active=true;
 if m.user_id is null or not (m.role='owner' or 'moderation'=any(m.permissions)) then
   raise exception 'ADMIN_FORBIDDEN' using errcode='42501';
 end if;
 if p_resolution is null or char_length(p_resolution)>300 then raise exception 'BAD_RESOLUTION'; end if;
 update public.zagadaj_reports set resolved_at=clock_timestamp(), resolved_by=auth.uid(), resolution=btrim(p_resolution)
 where id=p_id and resolved_at is null;
 return found;
end $function$;

revoke all on function public.zagraj_admin_reports(boolean) from public, anon;
revoke all on function public.zagraj_admin_resolve_report(uuid, text) from public, anon;
grant execute on function public.zagraj_admin_reports(boolean) to authenticated;
grant execute on function public.zagraj_admin_resolve_report(uuid, text) to authenticated;
