-- Ranking tygodnia (żetony zdobyte od poniedziałku) z nagrodami dla podium i aktywność znajomych. Baza: ggxfccvrswbnxfuavnht.

-- Nagrody za podium poprzedniego tygodnia: przyznawane raz, przy pierwszym otwarciu rankingu w nowym tygodniu.
create or replace function public.zagraj_weekly_award_previous()
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_start timestamp := date_trunc('week', now() at time zone 'Europe/Warsaw');
  v_prev timestamp := v_start - interval '7 days';
  v_key text := 'weekly:' || to_char(v_prev, 'IYYY-"W"IW');
  r record; prizes integer[] := array[100, 60, 30];
begin
  -- Pierwszy nagradzany tydzień zaczyna się 28.12.2026 (wcześniej były jednorazowe naliczenia na start żetonów).
  if v_prev < timestamp '2026-12-28' then return; end if;
  if exists(select 1 from public.zagraj_token_ledger where source_key like v_key || ':%') then return; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_key, 0));
  if exists(select 1 from public.zagraj_token_ledger where source_key like v_key || ':%') then return; end if;
  for r in
    select l.user_id, sum(l.amount) pts, row_number() over (order by sum(l.amount) desc, min(l.created_at)) pos
    from public.zagraj_token_ledger l
    where l.kind in ('game', 'bonus', 'badge', 'level') and l.amount > 0 and l.source_key not like 'weekly:%'
      and (l.created_at at time zone 'Europe/Warsaw') >= v_prev and (l.created_at at time zone 'Europe/Warsaw') < v_start
    group by l.user_id order by pts desc, min(l.created_at) limit 3
  loop
    insert into public.zagraj_token_ledger(user_id, kind, source_key, amount, label)
      values (r.user_id, 'bonus', v_key || ':' || r.pos, prizes[r.pos], 'Podium tygodnia: ' || r.pos || '. miejsce')
      on conflict do nothing;
  end loop;
end $$;
revoke all on function public.zagraj_weekly_award_previous() from public, anon, authenticated;

create or replace function public.zagraj_weekly_ranking(p_friends boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_start timestamp := date_trunc('week', now() at time zone 'Europe/Warsaw');
  v_rows jsonb; v_mine jsonb; v_last jsonb;
begin
  if v_me is null or exists(select 1 from auth.users u where u.id = v_me and coalesce(u.is_anonymous, false)) then
    raise exception 'NOT_SIGNED_IN';
  end if;
  perform public.zagraj_weekly_award_previous();

  with pts as (
    select l.user_id, sum(l.amount)::int points, min(l.created_at) first_at
    from public.zagraj_token_ledger l
    where l.kind in ('game', 'bonus', 'badge', 'level') and l.amount > 0 and l.source_key not like 'weekly:%'
      and (l.created_at at time zone 'Europe/Warsaw') >= v_start
      and (not p_friends or l.user_id = v_me or exists(
        select 1 from public.zagraj_friendships f
        where f.status = 'accepted' and ((f.user_a = v_me and f.user_b = l.user_id) or (f.user_b = v_me and f.user_a = l.user_id))))
    group by l.user_id
  ), ranked as (
    select p.*, row_number() over (order by p.points desc, p.first_at) pos from pts p
  ), shown as (
    select r.pos, r.points, r.user_id, coalesce(pr.display_name, 'Gracz') display_name, coalesce(pr.avatar, 'avatar-01') avatar
    from ranked r left join public.player_profiles pr on pr.user_id = r.user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('pos', s.pos, 'points', s.points, 'name', s.display_name, 'avatar', s.avatar,
           'userId', s.user_id, 'me', s.user_id = v_me) order by s.pos) filter (where s.pos <= 50), '[]'::jsonb),
         (select jsonb_build_object('pos', s2.pos, 'points', s2.points) from shown s2 where s2.user_id = v_me)
    into v_rows, v_mine from shown s;

  select jsonb_agg(jsonb_build_object('pos', split_part(l.source_key, ':', 3)::int, 'name', coalesce(pr.display_name, 'Gracz'), 'amount', l.amount) order by l.source_key)
    into v_last
    from public.zagraj_token_ledger l left join public.player_profiles pr on pr.user_id = l.user_id
    where l.source_key like 'weekly:' || to_char(v_start - interval '7 days', 'IYYY-"W"IW') || ':%';

  return jsonb_build_object('week', to_char(v_start, 'IYYY-"W"IW'), 'start', v_start::date, 'end', (v_start + interval '6 days')::date,
    'entries', v_rows, 'mine', v_mine, 'lastPodium', coalesce(v_last, '[]'::jsonb), 'prizes', jsonb_build_array(100, 60, 30));
end $$;
revoke all on function public.zagraj_weekly_ranking(boolean) from public, anon;
grant execute on function public.zagraj_weekly_ranking(boolean) to authenticated;

-- Co słychać u znajomych: awanse, odznaki, Hasełko, serie i podium z ostatnich 7 dni.
create or replace function public.zagraj_friends_activity(p_limit integer default 30)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'userId', l.user_id, 'name', coalesce(pr.display_name, 'Gracz'), 'avatar', coalesce(pr.avatar, 'avatar-01'),
      'type', case
        when l.kind = 'level' then 'level'
        when l.kind = 'badge' then 'badge'
        when l.source_key like 'daily:%' then 'daily'
        when l.source_key like 'streak:%' then 'streak'
        when l.source_key like 'weekly:%' then 'podium'
      end,
      'label', l.label, 'amount', l.amount, 'at', l.created_at) x
    from public.zagraj_token_ledger l
    join public.zagraj_friendships f on f.status = 'accepted'
      and ((f.user_a = auth.uid() and f.user_b = l.user_id) or (f.user_b = auth.uid() and f.user_a = l.user_id))
    left join public.player_profiles pr on pr.user_id = l.user_id
    where auth.uid() is not null and l.created_at > now() - interval '7 days'
      and (l.kind in ('level', 'badge') or l.source_key like 'daily:%' or l.source_key like 'streak:%' or l.source_key like 'weekly:%')
    order by l.created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), 60)
  ) t;
$$;
revoke all on function public.zagraj_friends_activity(integer) from public, anon;
grant execute on function public.zagraj_friends_activity(integer) to authenticated;
