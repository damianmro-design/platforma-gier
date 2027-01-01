-- Tylko lokalna, pusta baza testowa. Najpierw uruchamia testy poleceń, potem dokłada uproszczony sklep.
\set ON_ERROR_STOP on
\ir zagraj-polecenia-tests.sql
create table public.zagraj_shop_items(id text primary key, category text not null, name text not null, price integer not null check (price>0), sort_order integer not null default 0, active boolean not null default true);
create table public.zagraj_shop_owned(user_id uuid not null references auth.users(id) on delete cascade, item_id text not null references public.zagraj_shop_items(id), primary key(user_id,item_id));
\ir zagraj-okladka-za-zaproszenie.sql
\ir zagraj-okladka-za-zaproszenie.sql
do $$
declare c text;
begin
  assert (select array_agg(user_id) from public.zagraj_shop_owned)=array[pg_temp.u(1)], 'wcześniejsze zaproszenia';
  perform set_config('test.anon','false',false);
  perform pg_temp.login(15); c := public.zagraj_my_referral()->>'code';
  perform pg_temp.login(16); assert public.zagraj_claim_referral(c);
  assert not exists(select 1 from public.zagraj_shop_owned where user_id=pg_temp.u(15)), 'nic przed grą';
  perform pg_temp.play(16,'a'); perform pg_temp.play(16,'b');
  assert exists(select 1 from public.zagraj_shop_owned where user_id=pg_temp.u(15) and item_id='cover-crew'), 'okładka po grze';
  assert not exists(select 1 from public.zagraj_shop_owned where user_id=pg_temp.u(16)), 'zaproszona osoba jej nie dostaje';
  perform pg_temp.login(17); assert public.zagraj_claim_referral(c); perform pg_temp.play(17,'a');
  assert (select count(*) from public.zagraj_shop_owned where user_id=pg_temp.u(15))=1;
  assert not (select active from public.zagraj_shop_items where id='cover-crew');
end $$;
select 'ok: okładka za zaproszenie' as wynik;
