-- Isolated CI database only. Publiczny profil gracza.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000011'),('00000000-0000-0000-0000-000000000012'),('00000000-0000-0000-0000-000000000013');
insert into public.player_profiles(user_id,display_name,avatar) values ('00000000-0000-0000-0000-000000000011','Ala','avatar-02'),('00000000-0000-0000-0000-000000000012','Bartek','avatar-03'),('00000000-0000-0000-0000-000000000013','Celina','avatar-04');
insert into public.player_career_stats(auth_user_id,display_name,games_completed,wins,badges_count) values ('00000000-0000-0000-0000-000000000011','Ala',5,2,1);
insert into public.badge_catalog(code,title,description,icon,sort_order) values ('test_badge','Testowa','Opis','🏅',1) on conflict do nothing;
insert into public.player_badges(auth_user_id,badge_code) values ('00000000-0000-0000-0000-000000000011','test_badge');

-- Niezalogowany nie widzi profilu i nie może go wywołać.
do $$ begin
 if has_function_privilege('anon','public.zagraj_public_profile(uuid)','execute') then raise exception 'anon can read profiles'; end if;
 if has_table_privilege('authenticated','public.zagraj_profile_bio','select') then raise exception 'bio table readable directly'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
select public.zagraj_set_profile_bio('team',null,'Lubię teleturnieje i blef.','akta-nocy');

-- Własny nastrój wymaga poziomu 5.
do $$ begin
 begin perform public.zagraj_set_profile_bio('team','Trenuję blef',null,null); exception when others then
  if sqlerrm<>'MOOD_LEVEL' then raise; end if; return; end;
 raise exception 'custom mood allowed below level 5';
end $$;

-- Linki, e-maile i numery telefonów są odrzucane.
do $$ declare t text; begin
 foreach t in array array['Pisz na www.strona.pl','ala@example.com','zadzwoń 600 700 800','mój discord ala#1'] loop
  begin perform public.zagraj_set_profile_bio(null,null,t,null); raise exception 'contact accepted: %', t;
  exception when others then if sqlerrm not in ('PROFILE_CONTACT','RATE_LIMIT') then raise; end if; end;
 end loop;
end $$;

-- Inny zalogowany gracz widzi profil, ale bez e-maila i z samym miesiącem dołączenia.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
do $$ declare p jsonb := public.zagraj_public_profile('00000000-0000-0000-0000-000000000011'); begin
 if p is null then raise exception 'profile hidden from logged-in player'; end if;
 if p->>'displayName'<>'Ala' or p->>'moodPreset'<>'team' or p->>'favoriteGame'<>'akta-nocy' then raise exception 'wrong profile %', p; end if;
 if (p->'polowanie'->>'games')::int<>5 or jsonb_array_length(p->'polowanieBadges')<>1 then raise exception 'wrong stats %', p; end if;
 if p->>'friendStatus'<>'none' or (p->>'active')::boolean then raise exception 'wrong relation %', p; end if;
 if p ? 'email' or p->>'memberSince' !~ '^\d{4}-\d{2}$' then raise exception 'leaks data %', p; end if;
end $$;

-- Konto anonimowe nie widzi profilu.
select set_config('request.jwt.claims','{"is_anonymous":true}',true);
do $$ begin if public.zagraj_public_profile('00000000-0000-0000-0000-000000000011') is not null then raise exception 'anonymous sees profile'; end if; end $$;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);

-- Blokada ukrywa profil w obie strony.
reset role;
insert into public.zagadaj_blocks(blocker_id,blocked_id) values ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000013');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',true);
do $$ begin if public.zagraj_public_profile('00000000-0000-0000-0000-000000000011') is not null then raise exception 'blocked user sees profile'; end if; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
do $$ begin
 if public.zagraj_public_profile('00000000-0000-0000-0000-000000000013') is not null then raise exception 'blocker sees blocked profile'; end if;
 if public.zagraj_public_profile('00000000-0000-0000-0000-000000000011')->>'friendStatus'<>'self' then raise exception 'self status'; end if;
end $$;

-- Po poziomie 5 własny nastrój działa.
reset role;
insert into public.zagraj_reward_levels(user_id,verified_level) values ('00000000-0000-0000-0000-000000000011',5);
update public.zagraj_profile_bio set updated_at=now()-interval '1 minute';
set local role authenticated;
select public.zagraj_set_profile_bio('team','Trenuję blef przed piątkiem',null,null);
do $$ begin
 if (select mood_custom from public.zagraj_my_profile_bio())<>'Trenuję blef przed piątkiem' then raise exception 'custom mood not saved'; end if;
 if (select verified_level from public.zagraj_my_profile_bio())<>5 then raise exception 'level not returned'; end if;
end $$;
rollback;
select 'public profile tests ok';
