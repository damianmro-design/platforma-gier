-- REVIEW ONLY; apply after notification foundation and list drafts.
begin;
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
commit;
-- Only implemented categories are exposed. Existing notices and pending requests
-- are retained when preference is disabled. Test concurrent updates and producers.
