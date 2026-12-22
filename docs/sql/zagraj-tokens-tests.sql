-- Isolated CI database only. Żetony zaGRAj.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000021'),('00000000-0000-0000-0000-000000000022');
do $$ begin
 if has_function_privilege('authenticated','public.zagraj_credit_tokens(uuid,jsonb,integer,integer)','execute') then raise exception 'players can credit tokens'; end if;
 if has_function_privilege('anon','public.zagraj_my_tokens()','execute') then raise exception 'anon reads tokens'; end if;
 if has_table_privilege('authenticated','public.zagraj_token_ledger','select') or has_table_privilege('authenticated','public.zagraj_token_ledger','insert') then raise exception 'ledger exposed'; end if;
end $$;
set local role service_role;
-- 3 gry jednego dnia (jedna wygrana) + poziom 3 + 2 odznaki.
select public.zagraj_credit_tokens('00000000-0000-0000-0000-000000000021',
 '[{"key":"a|1","day":"2026-09-01","won":true,"game":"va-banque"},{"key":"a|2","day":"2026-09-01","won":false,"game":"szyfr"},{"key":"a|3","day":"2026-09-01","won":false,"game":"szyfr"}]'::jsonb,3,2);
reset role;
do $$ begin
 -- 50+20+20 za gry, 2x100 za poziomy 2 i 3, 2x50 za odznaki = 390
 if (select sum(amount) from public.zagraj_token_ledger where user_id='00000000-0000-0000-0000-000000000021')<>390 then raise exception 'wrong first balance'; end if;
end $$;
-- Ponowne wysłanie tych samych gier i poziomu nic nie dodaje.
set local role service_role;
select public.zagraj_credit_tokens('00000000-0000-0000-0000-000000000021',
 '[{"key":"a|1","day":"2026-09-01","won":true},{"key":"a|2","day":"2026-09-01","won":false}]'::jsonb,3,2);
reset role;
do $$ begin if (select sum(amount) from public.zagraj_token_ledger where user_id='00000000-0000-0000-0000-000000000021')<>390 then raise exception 'double credit'; end if; end $$;
-- Dzienny limit 200 za gry: 6 wygranych tego samego dnia = 200, nie 300.
set local role service_role;
select public.zagraj_credit_tokens('00000000-0000-0000-0000-000000000022',
 (select jsonb_agg(jsonb_build_object('key','b|'||i,'day','2026-09-02','won',true)) from generate_series(1,6) i),1,0);
reset role;
do $$ begin
 if (select sum(amount) from public.zagraj_token_ledger where user_id='00000000-0000-0000-0000-000000000022')<>200 then raise exception 'daily cap broken'; end if;
end $$;
-- Gra z przyszłości jest pomijana, a poziom nie może spaść.
set local role service_role;
select public.zagraj_credit_tokens('00000000-0000-0000-0000-000000000022','[{"key":"b|future","day":"2099-01-01","won":true}]'::jsonb,1,0);
reset role;
do $$ begin if exists(select 1 from public.zagraj_token_ledger where source_key='game:b|future') then raise exception 'future game credited'; end if; end $$;
-- Gracz widzi tylko swoje saldo.
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000021',true);
do $$ declare t jsonb := public.zagraj_my_tokens(); begin
 if (t->>'balance')::int<>390 or jsonb_array_length(t->'history')<>7 or not (t->>'synced')::boolean then raise exception 'wrong my tokens %', t; end if;
end $$;
do $$ begin
 begin perform public.zagraj_credit_tokens('00000000-0000-0000-0000-000000000021','[]'::jsonb,15,1000); exception when insufficient_privilege then return; end;
 raise exception 'player credited own tokens';
end $$;
rollback;
select 'token tests ok';
