-- Profil publiczny: ostatnie gry z Polowania na Milionera (tylko wynik i data).
do $mig$
declare d text; n text;
begin
 d := pg_get_functiondef('public.zagraj_public_profile(uuid)'::regprocedure);
 if position('polowanieRecent' in d) > 0 then return; end if;
 n := replace(d,
  $a$pb.auth_user_id=p_user), '[]'::jsonb)
 ) into v_result$a$,
  $b$pb.auth_user_id=p_user), '[]'::jsonb),
  'polowanieRecent', coalesce((select jsonb_agg(jsonb_build_object('won', g.won_game,
      'placement', case when g.won_game then 1 else g.final_memory_rank end, 'at', g.finished_at) order by g.finished_at desc)
     from (select pgs.won_game, pgs.final_memory_rank, pgs.finished_at from public.player_game_stats pgs
           where pgs.auth_user_id=p_user and pgs.rank_eligible and pgs.finished_at is not null
           order by pgs.finished_at desc limit 10) g), '[]'::jsonb)
 ) into v_result$b$);
 if n = d then raise exception 'zagraj_public_profile: anchor not found'; end if;
 execute n;
end $mig$;
