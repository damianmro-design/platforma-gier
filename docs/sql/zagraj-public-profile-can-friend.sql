-- Profil publiczny: czy gracz przyjmuje zaproszenia do znajomych (ustawienie w zaGADAj).
do $mig$
declare d text; n text;
begin
 d := pg_get_functiondef('public.zagraj_public_profile(uuid)'::regprocedure);
 if position('canFriend' in d) > 0 then return; end if;
 n := replace(d, $a$  'canMessage', $a$, $b$  'canFriend', p_user<>v_me and coalesce(s.allow_friend_requests,false),
  'canMessage', $b$);
 if n = d then raise exception 'zagraj_public_profile: anchor not found'; end if;
 execute n;
end $mig$;
