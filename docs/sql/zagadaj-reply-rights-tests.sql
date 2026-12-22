-- Isolated CI database only. Prawo do odpowiedzi przy ustawieniu "Nikt".
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000004'),('00000000-0000-0000-0000-000000000005'),('00000000-0000-0000-0000-000000000006');
insert into public.player_profiles(user_id,display_name) values ('00000000-0000-0000-0000-000000000004','Starter'),('00000000-0000-0000-0000-000000000005','Otwarty'),('00000000-0000-0000-0000-000000000006','Obcy');
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
-- 5 przyjmuje wiadomości; 4 i 6 nie zmieniają ustawień (domyślnie "Nikt").
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
select public.zagadaj_set_privacy('everyone');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
select set_config('test.rr',public.zagadaj_open('00000000-0000-0000-0000-000000000005')::text,true);
select public.zagadaj_send(current_setting('test.rr')::uuid,'Pierwsza wiadomość');
-- 5 może odpowiedzieć, ponownie otworzyć rozmowę i dać reakcję, choć 4 ma "Nikt".
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
do $$ begin
 if public.zagadaj_open('00000000-0000-0000-0000-000000000004')<>current_setting('test.rr')::uuid then raise exception 'Reopen returned another conversation'; end if;
end $$;
select public.zagadaj_send(current_setting('test.rr')::uuid,'Odpowiedź');
select public.zagadaj_set_reaction((select min(id) from public.zagadaj_messages where conversation_id=current_setting('test.rr')::uuid),'🎮');
-- Obcy (6) nadal nie może zacząć rozmowy z 4.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000006',true);
do $$ begin
 begin
 perform public.zagadaj_open('00000000-0000-0000-0000-000000000004');
 exception when others then return;
 end;
 raise exception 'Stranger opened conversation with private user';
end $$;
-- Blokada nadal zatrzymuje odpowiedź.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
select public.zagadaj_set_block('00000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
do $$ begin
 begin
 perform public.zagadaj_send(current_setting('test.rr')::uuid,'Po blokadzie');
 exception when others then return;
 end;
 raise exception 'Reply allowed after block';
end $$;
-- Bez wcześniejszej wiadomości od 5 nowa rozmowa 6 -> 5 działa tylko dzięki "Wszyscy".
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000006',true);
select public.zagadaj_open('00000000-0000-0000-0000-000000000005');
rollback;
