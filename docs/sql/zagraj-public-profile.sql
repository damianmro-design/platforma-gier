-- Publiczny profil gracza (projekt auth: ggxfccvrswbnxfuavnht).
-- Profil widzą tylko zalogowani gracze z pełnym kontem. Zablokowani (w obie strony) go nie widzą.
-- Nie zwracamy e-maila, wieku, miasta ani dokładnej daty rejestracji (tylko miesiąc).

create table if not exists public.zagraj_profile_bio (
 user_id uuid primary key references auth.users(id) on delete cascade,
 mood_preset text check (mood_preset in ('show','team','win','bluff','chill','party','think','afk')),
 mood_custom text check (mood_custom is null or char_length(mood_custom) between 1 and 40),
 about text check (about is null or char_length(about) between 1 and 300),
 favorite_game text check (favorite_game is null or favorite_game ~ '^[a-z0-9-]{1,40}$'),
 updated_at timestamptz not null default now()
);
alter table public.zagraj_profile_bio enable row level security;
revoke all on public.zagraj_profile_bio from public, anon, authenticated;

-- Odrzuca linki, adresy e-mail, nazwy komunikatorów i numery telefonów (ochrona młodszych graczy).
create or replace function public.zagraj_profile_text_ok(p_text text) returns boolean
language sql immutable set search_path='' as $$
 select p_text is null or not (p_text ~* '(https?://|www\.|\.(pl|com|net|org|eu|io|gg|me|tv)(\W|$)|@|discord|snapchat|snap:|insta|tiktok|whatsapp|telegram|messenger|[0-9][0-9 .-]{6,}[0-9])')
$$;
revoke all on function public.zagraj_profile_text_ok(text) from public, anon, authenticated;

create or replace function public.zagraj_set_profile_bio(p_mood_preset text, p_mood_custom text, p_about text, p_favorite_game text)
returns void language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_custom text; v_about text; v_level integer;
begin
 if v_user is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'AUTH_REQUIRED'; end if;
 v_custom := nullif(btrim(regexp_replace(coalesce(p_mood_custom,''), '\s+', ' ', 'g')), '');
 v_about := nullif(btrim(regexp_replace(coalesce(p_about,''), '[\r\n]{3,}', E'\n\n', 'g')), '');
 if char_length(v_custom) > 40 then raise exception 'MOOD_TOO_LONG'; end if;
 if char_length(v_about) > 300 then raise exception 'ABOUT_TOO_LONG'; end if;
 if not public.zagraj_profile_text_ok(v_custom) or not public.zagraj_profile_text_ok(v_about) then raise exception 'PROFILE_CONTACT'; end if;
 if v_custom is not null then
  select coalesce((select verified_level from public.zagraj_reward_levels where user_id=v_user),1) into v_level;
  if v_level < 5 then raise exception 'MOOD_LEVEL'; end if;
 end if;
 if exists(select 1 from public.zagraj_profile_bio where user_id=v_user and updated_at > now() - interval '3 seconds') then raise exception 'RATE_LIMIT'; end if;
 insert into public.zagraj_profile_bio(user_id,mood_preset,mood_custom,about,favorite_game,updated_at)
 values(v_user, nullif(p_mood_preset,''), v_custom, v_about, nullif(p_favorite_game,''), now())
 on conflict(user_id) do update set mood_preset=excluded.mood_preset, mood_custom=excluded.mood_custom,
  about=excluded.about, favorite_game=excluded.favorite_game, updated_at=now();
end $$;
revoke all on function public.zagraj_set_profile_bio(text,text,text,text) from public, anon, authenticated;
grant execute on function public.zagraj_set_profile_bio(text,text,text,text) to authenticated;

create or replace function public.zagraj_my_profile_bio()
returns table(mood_preset text, mood_custom text, about text, favorite_game text, verified_level integer)
language sql stable security definer set search_path='' as $$
 select b.mood_preset, b.mood_custom, b.about, b.favorite_game,
  coalesce((select l.verified_level from public.zagraj_reward_levels l where l.user_id=auth.uid()),1)
 from (select 1) one
 left join public.zagraj_profile_bio b on b.user_id=auth.uid()
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
$$;
revoke all on function public.zagraj_my_profile_bio() from public, anon, authenticated;
grant execute on function public.zagraj_my_profile_bio() to authenticated;

create or replace function public.zagraj_public_profile(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_me uuid := auth.uid(); v_result jsonb; v_friend text;
begin
 if v_me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_user is null then return null; end if;
 if not exists(select 1 from auth.users u where u.id=p_user and coalesce(u.is_anonymous,false)=false and u.deleted_at is null) then return null; end if;
 if p_user<>v_me and exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=v_me and b.blocked_id=p_user) or (b.blocker_id=p_user and b.blocked_id=v_me)) then return null; end if;

 select case when p_user=v_me then 'self'
  when f.status='accepted' then 'friend'
  when f.status is not null and f.requested_by=v_me then 'outgoing'
  when f.status is not null then 'incoming' else 'none' end
 into v_friend
 from (select 1) one
 left join public.zagraj_friendships f on f.user_a=least(v_me,p_user) and f.user_b=greatest(v_me,p_user);

 select jsonb_build_object(
  'userId', p_user,
  'displayName', coalesce(nullif(btrim(pp.display_name),''), nullif(btrim(pcs.display_name),''), 'Gracz'),
  'avatar', coalesce(pp.avatar,'avatar-01'),
  'frame', public.zagraj_visible_profile_frame(p_user),
  'memberSince', to_char(date_trunc('month', u.created_at), 'YYYY-MM'),
  'moodPreset', b.mood_preset,
  'moodCustom', b.mood_custom,
  'about', b.about,
  'favoriteGame', b.favorite_game,
  'friendStatus', v_friend,
  'canMessage', p_user<>v_me and (coalesce(s.contact_mode,'none')='everyone' or v_friend='friend'),
  'active', p_user<>v_me and v_friend='friend' and coalesce(s.share_activity,false)
            and exists(select 1 from public.zagadaj_activity a where a.user_id=p_user and a.seen_at>now()-interval '90 seconds'),
  'polowanie', jsonb_build_object('games', coalesce(pcs.games_completed,0), 'wins', coalesce(pcs.wins,0), 'badges', coalesce(pcs.badges_count,0)),
  'polowanieBadges', coalesce((select jsonb_agg(jsonb_build_object('code',bc.code,'title',bc.title,'icon',bc.icon) order by bc.sort_order)
     from public.player_badges pb join public.badge_catalog bc on bc.code=pb.badge_code where pb.auth_user_id=p_user), '[]'::jsonb)
 ) into v_result
 from auth.users u
 left join public.player_profiles pp on pp.user_id=u.id
 left join public.player_career_stats pcs on pcs.auth_user_id=u.id
 left join public.zagraj_profile_bio b on b.user_id=u.id
 left join public.zagadaj_settings s on s.user_id=u.id
 where u.id=p_user;
 return v_result;
end $$;
revoke all on function public.zagraj_public_profile(uuid) from public, anon, authenticated;
grant execute on function public.zagraj_public_profile(uuid) to authenticated;
