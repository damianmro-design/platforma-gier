-- Isolated CI database only. Sklep zaGRAj.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000031'),('00000000-0000-0000-0000-000000000032'),('00000000-0000-0000-0000-000000000033');
insert into public.player_profiles(user_id,display_name) values ('00000000-0000-0000-0000-000000000031','Kupujący'),('00000000-0000-0000-0000-000000000032','Obdarowana'),('00000000-0000-0000-0000-000000000033','Zablokowany');
insert into public.zagraj_token_ledger(user_id,kind,source_key,amount) values ('00000000-0000-0000-0000-000000000031','bonus','test:start',300);
do $$ begin
 if has_function_privilege('authenticated','public.zagraj_spend_tokens(uuid,integer,text,text)','execute') then raise exception 'spend exposed'; end if;
 if has_table_privilege('authenticated','public.zagraj_gifts','insert') or has_table_privilege('authenticated','public.zagraj_shop_owned','insert') then raise exception 'shop tables writable'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000031',true);
-- Zakup okładki za 150: zostaje 150, okładka ustawiona, drugi zakup odrzucony.
do $$ begin if public.zagraj_shop_buy('cover-neon')<>150 then raise exception 'wrong balance after buy'; end if; end $$;
do $$ begin begin perform public.zagraj_shop_buy('cover-neon'); exception when others then if sqlerrm<>'ALREADY_OWNED' then raise; end if; return; end; raise exception 'bought twice'; end $$;
-- Okładka za poziom: Mięta (poziom 2) niedostępna na poziomie 1, dostępna po awansie, nie da się jej kupić.
do $$ begin begin perform public.zagraj_shop_set_cover('cover-mint'); exception when others then if sqlerrm<>'NOT_OWNED' then raise; end if; return; end; raise exception 'level cover without level'; end $$;
do $$ begin begin perform public.zagraj_shop_buy('cover-mint'); exception when others then if sqlerrm<>'ITEM_NOT_FOUND' then raise; end if; return; end; raise exception 'level cover bought'; end $$;
reset role;
insert into public.zagraj_reward_levels(user_id,verified_level) values ('00000000-0000-0000-0000-000000000031',2);
set local role authenticated;
select public.zagraj_shop_set_cover('cover-mint');
select public.zagraj_shop_set_cover('cover-neon');
-- Za mało żetonów na Legendę (600).
do $$ begin begin perform public.zagraj_shop_buy('cover-legend'); exception when others then if sqlerrm<>'NOT_ENOUGH_TOKENS' then raise; end if; return; end; raise exception 'bought without tokens'; end $$;
-- Nie można ustawić nieposiadanej okładki ani kupić prezentu jako okładki.
do $$ begin begin perform public.zagraj_shop_set_cover('cover-ocean'); exception when others then if sqlerrm<>'NOT_OWNED' then raise; end if; return; end; raise exception 'set not owned cover'; end $$;
do $$ begin begin perform public.zagraj_shop_buy('gift-pizza'); exception when others then if sqlerrm<>'ITEM_NOT_FOUND' then raise; end if; return; end; raise exception 'gift bought as cover'; end $$;
-- Prezent dla drugiej osoby: -30. Prezent dla siebie odrzucony.
do $$ begin if public.zagraj_send_gift('00000000-0000-0000-0000-000000000032','gift-pizza')<>120 then raise exception 'gift price'; end if; end $$;
do $$ begin begin perform public.zagraj_send_gift('00000000-0000-0000-0000-000000000031','gift-pizza'); exception when others then if sqlerrm<>'INVALID_RECIPIENT' then raise; end if; return; end; raise exception 'self gift'; end $$;
-- Limit 3 prezentów dziennie dla tej samej osoby.
select public.zagraj_send_gift('00000000-0000-0000-0000-000000000032','gift-coffee');
select public.zagraj_send_gift('00000000-0000-0000-0000-000000000032','gift-coffee');
do $$ begin begin perform public.zagraj_send_gift('00000000-0000-0000-0000-000000000032','gift-coffee'); exception when others then if sqlerrm<>'GIFT_LIMIT' then raise; end if; return; end; raise exception 'gift limit'; end $$;
-- Zablokowanym nie da się wysłać prezentu.
reset role;
insert into public.zagadaj_blocks(blocker_id,blocked_id) values ('00000000-0000-0000-0000-000000000033','00000000-0000-0000-0000-000000000031');
set local role authenticated;
do $$ begin begin perform public.zagraj_send_gift('00000000-0000-0000-0000-000000000033','gift-coffee'); exception when others then if sqlerrm<>'INVALID_RECIPIENT' then raise; end if; return; end; raise exception 'gift to blocker'; end $$;
-- Profil obdarowanej pokazuje 3 prezenty, profil kupującego okładkę.
do $$ declare p jsonb := public.zagraj_public_profile('00000000-0000-0000-0000-000000000032'); begin
 if (p->>'giftsTotal')::int<>3 or p->'gifts'->0->>'fromName'<>'Kupujący' then raise exception 'gifts on profile %', p; end if;
 if public.zagraj_public_profile('00000000-0000-0000-0000-000000000031')->>'cover'<>'cover-neon' then raise exception 'cover missing'; end if;
 if (public.zagraj_shop_state()->>'balance')::int<>80 then raise exception 'state balance %', public.zagraj_shop_state(); end if;
end $$;
-- Tylko obdarowana może ukryć prezent.
reset role;
select set_config('test.gift',(select max(id) from public.zagraj_gifts where recipient_id='00000000-0000-0000-0000-000000000032')::text,true);
set local role authenticated;
select public.zagraj_hide_gift(current_setting('test.gift')::bigint);
reset role;
do $$ begin if (select hidden from public.zagraj_gifts where id=current_setting('test.gift')::bigint) then raise exception 'sender hid gift'; end if; end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000032',true);
select public.zagraj_hide_gift(current_setting('test.gift')::bigint);
do $$ begin if (public.zagraj_public_profile('00000000-0000-0000-0000-000000000032')->>'giftsTotal')::int<>2 then raise exception 'hide failed'; end if; end $$;
rollback;
select 'shop tests ok';
