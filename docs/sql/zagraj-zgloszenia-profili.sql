-- Zgłaszanie profili graczy + widok w panelu administratora. Baza: ggxfccvrswbnxfuavnht.
create table if not exists public.zagraj_profile_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null,
  reported_id uuid not null,
  reason text not null check (reason in ('rude_name','rude_bio','harassment','other')),
  snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid,
  resolution text
);
alter table public.zagraj_profile_reports enable row level security;
create unique index if not exists zagraj_profile_reports_open_uq
  on public.zagraj_profile_reports(reporter_id, reported_id) where resolved_at is null;

create or replace function public.zagraj_report_profile(p_user uuid, p_reason text)
 returns void language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid(); snap jsonb;
begin
  if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_user is null or p_user=me
     or p_reason not in ('rude_name','rude_bio','harassment','other') then
    raise exception 'Not allowed';
  end if;
  if not exists(select 1 from auth.users u where u.id=p_user and u.deleted_at is null) then raise exception 'Not allowed'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj:profile-report:'||me::text,0));
  if (select count(*) from public.zagraj_profile_reports where reporter_id=me and created_at>clock_timestamp()-interval '1 hour')>=10 then
    raise exception 'Rate limit';
  end if;
  select jsonb_build_object('displayName', pp.display_name, 'moodCustom', b.mood_custom, 'about', b.about)
    into snap
    from (select 1) one
    left join public.player_profiles pp on pp.user_id=p_user
    left join public.zagraj_profile_bio b on b.user_id=p_user;
  insert into public.zagraj_profile_reports(reporter_id, reported_id, reason, snapshot)
  values (me, p_user, p_reason, coalesce(snap,'{}'::jsonb))
  on conflict do nothing;
end $$;
revoke all on function public.zagraj_report_profile(uuid, text) from public, anon;
grant execute on function public.zagraj_report_profile(uuid, text) to authenticated;

create or replace function public.zagraj_admin_profile_reports(p_include_resolved boolean default false)
 returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare m public.zagraj_admin_members%rowtype;
begin
  select * into m from public.zagraj_admin_members where user_id=auth.uid() and active=true;
  if m.user_id is null or not (m.role='owner' or 'moderation'=any(m.permissions)) then
    raise exception 'ADMIN_FORBIDDEN' using errcode='42501';
  end if;
  return jsonb_build_object(
    'openCount', (select count(*) from public.zagraj_profile_reports where resolved_at is null),
    'reports', (select coalesce(jsonb_agg(row_to_json(x) order by x."createdAt" desc), '[]'::jsonb) from (
      select r.id, r.created_at "createdAt", r.reason, r.snapshot,
        r.reporter_id "reporterId", coalesce(nullif(btrim(p1.display_name),''),'Gracz') "reporterName",
        r.reported_id "reportedId", coalesce(nullif(btrim(p2.display_name),''),'Gracz') "reportedName",
        (select count(*) from public.zagraj_profile_reports r2 where r2.reported_id=r.reported_id) "reportedTotal",
        r.resolved_at "resolvedAt", r.resolution
      from public.zagraj_profile_reports r
      left join public.player_profiles p1 on p1.user_id=r.reporter_id
      left join public.player_profiles p2 on p2.user_id=r.reported_id
      where p_include_resolved or r.resolved_at is null
      order by r.created_at desc limit 200) x)
  );
end $$;

create or replace function public.zagraj_admin_resolve_profile_report(p_id uuid, p_resolution text, p_reset boolean default false)
 returns boolean language plpgsql security definer set search_path to '' as $$
declare m public.zagraj_admin_members%rowtype; v_target uuid;
begin
  select * into m from public.zagraj_admin_members where user_id=auth.uid() and active=true;
  if m.user_id is null or not (m.role='owner' or 'moderation'=any(m.permissions)) then
    raise exception 'ADMIN_FORBIDDEN' using errcode='42501';
  end if;
  select reported_id into v_target from public.zagraj_profile_reports where id=p_id;
  if v_target is null then return false; end if;
  if p_reset then
    update public.player_profiles set display_name='Gracz' where user_id=v_target;
    update public.zagraj_profile_bio set about=null, mood_custom=null where user_id=v_target;
  end if;
  if p_resolution is null or char_length(p_resolution)>300 then raise exception 'BAD_RESOLUTION'; end if;
  update public.zagraj_profile_reports set resolved_at=clock_timestamp(), resolved_by=auth.uid(), resolution=btrim(p_resolution)
  where reported_id=v_target and resolved_at is null;
  return true;
end $$;
revoke all on function public.zagraj_admin_profile_reports(boolean) from public, anon;
revoke all on function public.zagraj_admin_resolve_profile_report(uuid, text, boolean) from public, anon;
grant execute on function public.zagraj_admin_profile_reports(boolean) to authenticated;
grant execute on function public.zagraj_admin_resolve_profile_report(uuid, text, boolean) to authenticated;
