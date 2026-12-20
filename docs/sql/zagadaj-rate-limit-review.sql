-- REVIEW ONLY; apply after consolidated review migration.
begin;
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
commit;
-- Successful creations only; deleted friendships do not reset quota.
-- Add scheduled retention cleanup and search/failed-attempt throttling before launch.
