-- Projekt platforma-gier (glcjetxskjnlbeegirln).
-- Statystyki gier do publicznego profilu. Wywołuje je tylko serwer zaGRAj z tokenem
-- zalogowanego gracza (nagłówek x-partyplay-auth), po sprawdzeniu w projekcie auth,
-- że oglądający może zobaczyć profil. Zwraca tylko liczby i 5 ostatnich gier bez nazw innych graczy.

create or replace function app_private.get_partyplay_public_stats_internal(p_user uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 request_headers jsonb; access_token text; auth_response extensions.http_response; auth_user jsonb;
 summary_json jsonb; recent_json jsonb; pod_stats jsonb;
begin
 if p_user is null then raise exception 'PLAYER_REQUIRED'; end if;
 request_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
 access_token := nullif(trim(request_headers ->> 'x-partyplay-auth'), '');
 if access_token is null then raise exception 'PARTYPLAY_AUTH_REQUIRED'; end if;
 select * into auth_response from extensions.http((
  'GET','https://ggxfccvrswbnxfuavnht.supabase.co/auth/v1/user',
  array[('apikey','sb_publishable_VYFJaikKR2Jnb9x8MghtOw_kZ0BuN3R')::extensions.http_header,
        ('Authorization','Bearer ' || access_token)::extensions.http_header],
  null,null)::extensions.http_request);
 if auth_response.status <> 200 then raise exception 'PARTYPLAY_AUTH_INVALID'; end if;
 auth_user := auth_response.content::jsonb;
 if auth_user ->> 'id' is null or coalesce((auth_user ->> 'is_anonymous')::boolean, false) then raise exception 'PARTYPLAY_AUTH_INVALID'; end if;

 with base as (select * from app_private.partyplay_game_results where partyplay_user_id=p_user),
 per_game as (select game_slug, count(*) games_completed, count(*) filter (where won) wins from base group by game_slug)
 select jsonb_build_object(
  'games_completed',(select count(*) from base),
  'wins',(select count(*) from base where won),
  'last_played_at',(select max(completed_at) from base),
  'games',coalesce((select jsonb_agg(jsonb_build_object('gameSlug',game_slug,'gamesCompleted',games_completed,'wins',wins) order by game_slug) from per_game),'[]'::jsonb)
 ) into summary_json;

 select coalesce(jsonb_agg(jsonb_build_object('game_slug',x.game_slug,'placement',x.placement,'won',x.won,'completed_at',x.completed_at) order by x.completed_at desc),'[]'::jsonb)
 into recent_json
 from (select game_slug, placement, won, completed_at from app_private.partyplay_game_results where partyplay_user_id=p_user order by completed_at desc limit 5) x;

 select jsonb_build_object(
  'oszustWins',count(*) filter (where result_data->>'role'='saboteur' and won),
  'correctFinalVotes',count(*) filter (where coalesce((result_data->>'finalVoteCorrect')::boolean,false)),
  'perfectCoverWins',count(*) filter (where result_data->>'role'='saboteur' and won and coalesce((result_data->>'suspicionVotesReceived')::integer,0)=0),
  'innocentFinalDefenderWins',count(*) filter (where result_data->>'role'='agent' and won and coalesce((result_data->>'wasFinalDefender')::boolean,false)),
  'interrogatedWins',count(*) filter (where won and coalesce((result_data->>'wasInterrogated')::boolean,false))
 ) into pod_stats
 from app_private.partyplay_game_results where partyplay_user_id=p_user and game_slug='pod-przykrywka';

 return jsonb_build_object('summary',coalesce(summary_json,'{}'::jsonb),'recent',recent_json,'podPrzykrywka',coalesce(pod_stats,'{}'::jsonb));
end $$;
revoke all on function app_private.get_partyplay_public_stats_internal(uuid) from public;
grant execute on function app_private.get_partyplay_public_stats_internal(uuid) to anon, authenticated;

create or replace function public.get_partyplay_public_stats(p_user uuid)
returns jsonb language sql set search_path='' as $$
 select app_private.get_partyplay_public_stats_internal(p_user);
$$;
revoke all on function public.get_partyplay_public_stats(uuid) from public;
grant execute on function public.get_partyplay_public_stats(uuid) to anon, authenticated;
