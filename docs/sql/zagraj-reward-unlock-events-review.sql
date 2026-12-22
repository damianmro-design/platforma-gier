begin;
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
commit;
