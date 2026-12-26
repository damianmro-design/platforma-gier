-- Synthetic database only, after fixture and consolidated migration.
begin;
insert into auth.users(id,email_confirmed_at) values ('00000000-0000-0000-0000-000000000001',now());
update public.zagraj_game_access_policy set capture_enabled=true,rewards_enabled=true,starter_slots=0,open_slugs=array['game-1','game-2','game-3'],overflow_tokens=100;
do $$
declare c text; result text; n bigint;
begin
 c:=public.zagraj_get_or_create_referral_code('00000000-0000-0000-0000-000000000001');
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000002',null,jsonb_build_object('zagraj_referral_candidate',c));
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000002');
 if result is distinct from 'not_confirmed' then raise exception 'Unconfirmed: %',result; end if;
 update auth.users set email_confirmed_at=now() where id='00000000-0000-0000-0000-000000000002';
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000002');
 if result is distinct from 'key' then raise exception 'First reward: %',result; end if;
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000002');
 if result is distinct from 'already_rewarded' then raise exception 'Duplicate: %',result; end if;
 result:=public.zagraj_redeem_game_key('00000000-0000-0000-0000-000000000001','game-4');
 if result is distinct from 'unlocked' then raise exception 'Redeem: %',result; end if;
 result:=public.zagraj_redeem_game_key('00000000-0000-0000-0000-000000000001','game-4');
 if result is distinct from 'already_owned' then raise exception 'Duplicate redeem: %',result; end if;
 select sum(amount) into n from public.zagraj_referral_key_ledger;
 if n is distinct from 0 then raise exception 'Balance: %',n; end if;
end $$;
do $$
declare c text; result text; n bigint;
begin
 c:=public.zagraj_get_or_create_referral_code('00000000-0000-0000-0000-000000000001');
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000003',now(),jsonb_build_object('zagraj_referral_candidate',c));
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000003');
 if result is distinct from 'key' then raise exception 'Second key: %',result; end if;
 result:=public.zagraj_redeem_game_key('00000000-0000-0000-0000-000000000001','game-5');
 if result is distinct from 'unlocked' then raise exception 'Final game: %',result; end if;
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000004',now(),jsonb_build_object('zagraj_referral_candidate',c));
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000004');
 if result is distinct from 'tokens' then raise exception 'Overflow: %',result; end if;
 perform public.zagraj_process_referral('00000000-0000-0000-0000-000000000004');
 select sum(amount) into n from public.zagraj_token_ledger where user_id='00000000-0000-0000-0000-000000000001';
 if n is distinct from 100 then raise exception 'Token balance: %',n; end if;
 if has_table_privilege('authenticated','public.zagraj_referral_key_ledger','INSERT') or has_table_privilege('anon','public.zagraj_game_entitlements','INSERT') or has_function_privilege('authenticated','public.zagraj_reward_referral(uuid)','EXECUTE') then raise exception 'Unexpected client write privilege'; end if;
end $$;
update public.zagraj_game_access_policy set hosting_gate_enabled=true;
set local role service_role;
do $$
begin
 if public.zagraj_check_host_access(null,'game-4') is distinct from 'login_required' then raise exception 'Anonymous hosting'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000002','game-1') is distinct from 'allowed' then raise exception 'Starter access'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000002','game-4') is distinct from 'locked' then raise exception 'Locked access'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000001','game-4') is distinct from 'allowed' then raise exception 'Entitlement access'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000001','missing') is distinct from 'unavailable' then raise exception 'Unknown game'; end if;
end $$;
reset role;
-- Worker and notification tests with synthetic accounts.
insert into auth.users(id,email_confirmed_at,raw_user_meta_data)
select '00000000-0000-0000-0000-000000000005',now(),jsonb_build_object('zagraj_referral_candidate',code)
from public.zagraj_referral_codes where user_id='00000000-0000-0000-0000-000000000001';
set local role service_role;
do $$
declare result jsonb; notices jsonb; notice_id uuid;
begin
 result:=public.zagraj_process_referral_batch(25);
 if (result->>'processed')::integer is distinct from 1 then raise exception 'Worker: %',result; end if;
 result:=public.zagraj_process_referral_batch(25);
 if (result->>'processed')::integer is distinct from 0 then raise exception 'Duplicate worker: %',result; end if;
 notices:=public.zagraj_referral_notifications('00000000-0000-0000-0000-000000000001');
 if jsonb_array_length(notices)<>4 then raise exception 'Notifications: %',notices; end if;
 notice_id:=(notices->0->>'id')::uuid;
 if public.zagraj_read_referral_notification('00000000-0000-0000-0000-000000000002',notice_id) then raise exception 'Cross-account read'; end if;
 if not public.zagraj_read_referral_notification('00000000-0000-0000-0000-000000000001',notice_id) then raise exception 'Own notification read'; end if;
 if jsonb_array_length(public.zagraj_referral_notifications('00000000-0000-0000-0000-000000000001'))<>3 then raise exception 'Unread count'; end if;
end $$;
reset role;
rollback;

-- Druga paczka: prawdziwe role Supabase, awarie, retry, bramka zewnętrznego silnika.
begin;
create function pg_temp.ok(p_ok boolean,p_name text) returns void language plpgsql as $$
begin if p_ok is distinct from true then raise exception 'FAILED: %',p_name; end if; end $$;
create function pg_temp.uid(n integer) returns uuid language sql as $$ select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid $$;
grant execute on all functions in schema pg_temp to public;

-- Uprawnienia: wszystko, co dodaje migracja, jest zamknięte dla klientów mimo domyślnych grantów.
select pg_temp.ok(not has_table_privilege('service_role','auth.users','SELECT'),'fixture mirrors Supabase auth grants');
select pg_temp.ok(not exists(select 1 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like 'zagraj%' and p.proname<>'zagraj_referral_admin_retry'
 and (has_function_privilege('anon',p.oid,'EXECUTE') or has_function_privilege('authenticated',p.oid,'EXECUTE'))),'client can execute program function');
select pg_temp.ok(not exists(select 1 from pg_class c cross join unnest(array['anon','authenticated']) r cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p
 where c.relnamespace='public'::regnamespace and c.relkind='r' and c.relname ~ '^zagraj_(referral|game_)' and has_table_privilege(r,c.oid,p)),'client table privilege');
select pg_temp.ok(not exists(select 1 from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r' and c.relname ~ '^zagraj_(referral|game_)' and not c.relrowsecurity),'RLS enabled');

select pg_temp.ok((select open_slugs from public.zagraj_game_access_policy)=array['floor-party'],'Zasięg is outside the program');
-- Wyłączony program nic nie zapisuje i nie blokuje.
set local role service_role;
select pg_temp.ok(public.zagraj_check_host_access(null,'game-4')='gate_disabled','disabled gate is distinguishable');
select pg_temp.ok(public.zagraj_process_referral_batch(25)->>'enabled'='false','disabled worker');
reset role;

-- Uprawnienia dotychczasowych graczy: dry run, zapis, powtórka.
insert into auth.users(id,created_at,email_confirmed_at) values(pg_temp.uid(50),now()-interval '90 days',now()-interval '90 days'),(pg_temp.uid(51),now()-interval '90 days',null);
insert into auth.users(id,created_at,email_confirmed_at,is_anonymous) values(pg_temp.uid(52),now()-interval '90 days',now(),true);
set local role service_role;
select pg_temp.ok(public.zagraj_backfill_legacy_access(now()-interval '1 day',array['game-4','game-5','game-5'])=4,'legacy dry run counts all non-anonymous accounts');
select pg_temp.ok((select count(*) from public.zagraj_game_entitlements)=0,'legacy dry run writes nothing');
select pg_temp.ok(public.zagraj_backfill_legacy_access(now()-interval '1 day',array['game-4','game-5'],true)=4,'legacy apply');
select pg_temp.ok(public.zagraj_backfill_legacy_access(now()-interval '1 day',array['game-4','game-5'],true)=0,'legacy repeat');
do $$ begin perform public.zagraj_backfill_legacy_access(now()-interval '1 day',array['game-hidden'],true); raise exception 'FAILED: hidden legacy'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end $$;
-- Błędna lista gier poza programem.
do $$ begin update public.zagraj_game_access_policy set capture_enabled=true,rewards_enabled=true,overflow_tokens=100,open_slugs=array['game-1','game-hidden']; raise exception 'FAILED: hidden open game'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end $$;
update public.zagraj_game_access_policy set capture_enabled=true,rewards_enabled=true,starter_slots=0,open_slugs=array['game-1','game-2','game-3'],overflow_tokens=100;
reset role;

-- Rejestracja wykonywana przez rolę usługi auth.
insert into auth.users(id,email_confirmed_at) values(pg_temp.uid(1),now());
set local role service_role;
create temp table codes as select public.zagraj_get_or_create_referral_code(pg_temp.uid(1)) as code;
select pg_temp.ok(public.zagraj_get_or_create_referral_code(pg_temp.uid(1))=(select code from codes),'code is stable');
grant select on codes to supabase_auth_admin;
reset role;
set local role supabase_auth_admin;
insert into auth.users(id,raw_user_meta_data) select pg_temp.uid(2),jsonb_build_object('zagraj_referral_candidate','NIEISTNIEJE123.'||lower(code)) from codes;
insert into auth.users(id,raw_user_meta_data) values(pg_temp.uid(3),'{"zagraj_referral_candidate":"NIEISTNIEJE123"}'),(pg_temp.uid(4),'{"zagraj_referral_candidate":{"a":[1]}}'),(pg_temp.uid(5),null);
insert into auth.users(id,is_anonymous,raw_user_meta_data) select pg_temp.uid(6),true,jsonb_build_object('zagraj_referral_candidate',code) from codes;
update auth.users set is_anonymous=false,email_confirmed_at=now() where id=pg_temp.uid(6);
reset role;
select pg_temp.ok((select array_agg(referred_id) from public.zagraj_referrals)=array[pg_temp.uid(2)],'only real code on a new account creates a referral');
-- Awaria zapisu polecenia nie blokuje założenia konta.
alter table public.zagraj_referrals add constraint broken check(false) not valid;
set local role supabase_auth_admin;
insert into auth.users(id,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(7),now(),jsonb_build_object('zagraj_referral_candidate',code) from codes;
reset role;
alter table public.zagraj_referrals drop constraint broken;
select pg_temp.ok(exists(select 1 from auth.users where id=pg_temp.uid(7)) and not exists(select 1 from public.zagraj_referrals where referred_id=pg_temp.uid(7)),'signup survives referral failure');

-- Niepotwierdzone konto czeka, nie zużywa prób i jest widoczne w podsumowaniu.
set local role service_role;
select pg_temp.ok((public.zagraj_process_referral_batch(25)->>'processed')::int=0,'unconfirmed not processed');
select pg_temp.ok((public.zagraj_referral_admin_summary()->>'awaiting_email')::int=1,'awaiting email visible');
select pg_temp.ok((select reward_attempts from public.zagraj_referrals)=0,'waiting costs no attempts');
reset role;
update auth.users set email_confirmed_at=now() where id=pg_temp.uid(2);
set local role service_role;
select pg_temp.ok((public.zagraj_process_referral_batch(25)->>'processed')::int=1,'confirmed processed');
select pg_temp.ok(public.zagraj_redeem_game_key(pg_temp.uid(1),'game-hidden')='unavailable','hidden game not redeemable');
select pg_temp.ok(public.zagraj_redeem_game_key(pg_temp.uid(1),'game-1')='already_owned','starter costs nothing');
select pg_temp.ok(public.zagraj_redeem_game_key(pg_temp.uid(1),'game-4')='unlocked','redeem as service_role');
select pg_temp.ok(public.zagraj_redeem_game_key(pg_temp.uid(1),'game-5')='insufficient_keys','no negative balance');
select pg_temp.ok(jsonb_array_length(public.zagraj_referral_dashboard(pg_temp.uid(1))->'games')=5,'dashboard shows visible games only');
reset role;

-- Retry: nagroda nieskonfigurowana, rosnące odstępy, 8 prób, potem ręczna weryfikacja.
insert into public.zagraj_game_entitlements(user_id,game_slug,source) values(pg_temp.uid(1),'game-5','admin');
update public.zagraj_game_access_policy set overflow_tokens=0;
insert into auth.users(id,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(8),now(),jsonb_build_object('zagraj_referral_candidate',code) from codes;
set local role service_role;
do $$
declare i integer; r jsonb; w interval; prev interval:='0';
begin
 for i in 1..8 loop
  r:=public.zagraj_process_referral_batch(25);
  if (r->>'failed')::int<>1 then raise exception 'FAILED: attempt % %',i,r; end if;
  select reward_retry_at-now() into w from public.zagraj_referrals where reward_attempts=i and reward_last_error='overflow_not_configured';
  if w is null or w<=prev or w>interval '1 day' then raise exception 'FAILED: backoff % %',i,w; end if;
  prev:=w;
  if (public.zagraj_process_referral_batch(25)->>'failed')::int<>0 then raise exception 'FAILED: retried too early'; end if;
  update public.zagraj_referrals set reward_retry_at=now()-interval '1 second' where reward_attempts=i;
 end loop;
 r:=public.zagraj_process_referral_batch(25);
 if (r->>'failed')::int<>0 or (r->>'manual_review')::int<>1 then raise exception 'FAILED: manual review %',r; end if;
 r:=public.zagraj_referral_admin_summary();
 if (r->>'manual_review')::int<>1 or jsonb_array_length(r->'issues')<>1 or r->'issues'->0->>'last_error'<>'overflow_not_configured' then raise exception 'FAILED: admin issues %',r; end if;
 if r::text like '%00000000-0000-0000-0000-00000000000_%' then raise exception 'FAILED: admin summary leaks account ids'; end if;
end $$;
update public.zagraj_game_access_policy set overflow_tokens=100;
update public.zagraj_referrals set reward_attempts=0,reward_retry_at=null where reward_attempts=8;
select pg_temp.ok((public.zagraj_process_referral_batch(25)->>'processed')::int=1,'recovers after configuration fix');
select pg_temp.ok((select sum(amount) from public.zagraj_token_ledger where user_id=pg_temp.uid(1))=100,'overflow paid once');
reset role;

-- Jedno uszkodzone polecenie nie zatrzymuje reszty partii.
insert into auth.users(id,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(n),now(),jsonb_build_object('zagraj_referral_candidate',code) from codes,generate_series(20,21) n;
insert into public.zagraj_token_ledger(user_id,kind,source_key,amount) select pg_temp.uid(1),'bonus','referral:'||id,1 from public.zagraj_referrals where referred_id=pg_temp.uid(20);
set local role service_role;
select pg_temp.ok(public.zagraj_process_referral_batch(25) @> '{"processed":1,"failed":1}','batch isolates failures');
select pg_temp.ok((select reward_last_error from public.zagraj_referrals where referred_id=pg_temp.uid(20))='error_23505','error code recorded');
reset role;

-- Bramka Polowania: bezpośredni insert do games, bez wpływu na trwające gry i tryb testowy.
insert into public.games(code,host_user_id) values('OLD1',pg_temp.uid(2));
update public.zagraj_catalog_games set published='{"title":"Polowanie","isVisible":true}' where slug='polowanie-na-milionera';
update public.zagraj_game_access_policy set hosting_gate_enabled=true;
do $$ begin insert into public.games(code,host_user_id) values('NEW1',pg_temp.uid(2)); raise exception 'FAILED: locked host created game'; exception when others then if sqlerrm<>'ZAGRAJ_HOST_LOCKED' then raise; end if; end $$;
insert into public.games(code,host_user_id) select 'GST'||n,pg_temp.uid(99) from generate_series(1,3) n;
do $$ begin insert into public.games(code,host_user_id) values('GST4',pg_temp.uid(99)); raise exception 'FAILED: fourth guest game'; exception when others then if sqlerrm<>'ZAGRAJ_HOST_LOGIN_REQUIRED' then raise; end if; end $$;
insert into public.games(code,host_user_id,is_test_mode) values('TEST',pg_temp.uid(2),true);
update public.games set current_phase='round_1' where code='OLD1';
insert into public.zagraj_game_entitlements(user_id,game_slug,source) values(pg_temp.uid(2),'polowanie-na-milionera','admin');
insert into public.games(code,host_user_id) values('NEW3',pg_temp.uid(2));

-- Usunięcie poleconego konta kasuje polecenie, ale nie zabiera wydanej nagrody.
delete from auth.users where id=pg_temp.uid(2);
select pg_temp.ok((select count(*) from public.zagraj_referral_key_ledger where user_id=pg_temp.uid(1) and amount=1)=1,'reward survives referred account deletion');
delete from auth.users where id=pg_temp.uid(1);
select pg_temp.ok((select count(*) from public.zagraj_referrals)=0,'referrer deletion cascades');
-- Zasady właściciela: domyślna konfiguracja, 3 dowolne gry na koncie, Klucze dopiero na kolejne.
update public.zagraj_game_access_policy set starter_slots=default,open_slugs='{}',overflow_tokens=default,guest_plays=default;
update public.zagraj_catalog_games set published='{"isVisible":false}' where slug='polowanie-na-milionera';
insert into auth.users(id,email,email_confirmed_at) values(pg_temp.uid(60),'host@example.com',now());
set local role service_role;
select pg_temp.ok(public.zagraj_host_access(null,'game-5')='{"access":"login_required","guest_plays":3,"starters_free":3}','guest gets limit from policy');
select pg_temp.ok(public.zagraj_host_access(pg_temp.uid(60),'game-5')->>'access'='starter_available','account may choose any game');
select pg_temp.ok(public.zagraj_redeem_game_key(pg_temp.uid(60),'game-5')='starter_available','free slot is used before a key');
select pg_temp.ok(public.zagraj_claim_starter_game(pg_temp.uid(60),'game-5')='unlocked','first starter');
select pg_temp.ok(public.zagraj_claim_starter_game(pg_temp.uid(60),'game-5')='already_owned','repeat does not take a slot');
select pg_temp.ok(public.zagraj_claim_starter_game(pg_temp.uid(60),'game-hidden')='unavailable','hidden starter');
select pg_temp.ok(public.zagraj_claim_starter_game(pg_temp.uid(52),'game-5')='ineligible' and public.zagraj_claim_starter_game(pg_temp.uid(51),'game-5')='ineligible','anonymous and unconfirmed cannot choose');
select pg_temp.ok(public.zagraj_check_host_access(pg_temp.uid(60),'game-5')='allowed','chosen game is unlimited');
-- 5 widocznych gier, 3 miejsca: tylko 2 Klucze mają sens, trzecie polecenie daje 100 Żetonów.
insert into codes select public.zagraj_get_or_create_referral_code(pg_temp.uid(60));
reset role;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(60+n),'friend'||n||'@example.com',now(),jsonb_build_object('zagraj_referral_candidate',(select code from public.zagraj_referral_codes where user_id=pg_temp.uid(60))) from generate_series(1,3) n;
set local role service_role;
select pg_temp.ok((public.zagraj_process_referral_batch(25)->>'processed')::int=3,'three friends');
select pg_temp.ok((select sum(amount) from public.zagraj_referral_key_ledger where user_id=pg_temp.uid(60))=2,'keys only beyond starter slots');
select pg_temp.ok((select sum(amount) from public.zagraj_token_ledger where user_id=pg_temp.uid(60))=100,'default overflow tokens');
select pg_temp.ok(public.zagraj_claim_starter_game(pg_temp.uid(60),'game-1')='unlocked' and public.zagraj_claim_starter_game(pg_temp.uid(60),'game-2')='unlocked','remaining starters');
select pg_temp.ok(public.zagraj_claim_starter_game(pg_temp.uid(60),'game-3')='no_starters_left','fourth starter refused');
select pg_temp.ok(public.zagraj_check_host_access(pg_temp.uid(60),'game-3')='locked','fourth game locked');
select pg_temp.ok(public.zagraj_redeem_game_key(pg_temp.uid(60),'game-3')='unlocked','key opens fourth game');
select pg_temp.ok(public.zagraj_referral_dashboard(pg_temp.uid(60)) @> '{"starter_slots":3,"starters_free":0,"keys":1}','dashboard counts slots');
select pg_temp.ok((public.zagraj_referral_admin_summary()->>'starters_chosen')::int=3,'admin counts starters');
reset role;
-- Druga rejestracja na tę samą skrzynkę.
select pg_temp.ok(public.zagraj_mailbox('A.b.C+x@GoogleMail.com')='abc@gmail.com' and public.zagraj_mailbox('a.b+x@wp.pl')='a.b@wp.pl','mailbox normalization');
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(70),'Host+2@example.com',now(),jsonb_build_object('zagraj_referral_candidate',code) from public.zagraj_referral_codes where user_id=pg_temp.uid(60);
set local role service_role;
select pg_temp.ok(public.zagraj_process_referral_batch(25) @> '{"processed":1,"failed":0}','duplicate mailbox closed without retries');
select pg_temp.ok((select status from public.zagraj_referrals where referred_id=pg_temp.uid(70))='rejected','duplicate mailbox rejected');
reset role;
-- Dwa aliasy potwierdzone przed rozliczeniem: tylko pierwszy może dać nagrodę.
-- Celowo przetwarzamy późniejsze konto jako pierwsze.
insert into auth.users(id,email,email_confirmed_at,created_at,raw_user_meta_data)
select pg_temp.uid(n),email,now()-make_interval(mins=>age),now()-interval '1 hour',jsonb_build_object('zagraj_referral_candidate',code)
from public.zagraj_referral_codes cross join (values
 (71,'first.alias@gmail.com',20),(72,'firstalias+2@googlemail.com',10)
) a(n,email,age) where user_id=pg_temp.uid(60);
set local role service_role;
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(72))='rejected_same_mailbox','later confirmed alias cannot earn first');
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(71)) in ('key','tokens'),'first confirmed alias earns reward');
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(71))='already_rewarded','first confirmed alias cannot earn twice');
select pg_temp.ok((select count(*) from public.zagraj_referrals where referred_id in (pg_temp.uid(71),pg_temp.uid(72)) and status='rewarded')=1,'exactly one rewarded alias');
reset role;
-- Wcześniejsza data potwierdzenia nie może dać drugiej nagrody, jeśli inny alias
-- został już rozliczony (np. potwierdzenie stało się widoczne później).
insert into auth.users(id,email,email_confirmed_at,created_at,raw_user_meta_data)
select pg_temp.uid(73),'firstalias+3@gmail.com',now()-interval '30 minutes',now()-interval '1 hour',
 jsonb_build_object('zagraj_referral_candidate',code) from public.zagraj_referral_codes where user_id=pg_temp.uid(60);
set local role service_role;
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(73))='rejected_same_mailbox','already rewarded mailbox wins over timestamp');
reset role;
-- Rejestracja przez Google: konto bez kodu w metadanych, przypisanie po stronie serwera.
insert into auth.users(id,email,email_confirmed_at,created_at,is_anonymous,raw_app_meta_data) values
 (pg_temp.uid(80),'g@example.com',now(),now(),false,'{"provider":"google"}'),
 (pg_temp.uid(81),'old@example.com',now(),now()-interval '11 minutes',false,'{"provider":"google"}'),
 (pg_temp.uid(82),'mail@example.com',now(),now(),false,'{"provider":"email"}');
create temp table host as select code from public.zagraj_referral_codes where user_id=pg_temp.uid(60);
grant select on host to service_role;
set local role service_role;
select pg_temp.ok(not public.zagraj_claim_oauth_referral(pg_temp.uid(80),'NIEISTNIEJE123') and not public.zagraj_claim_oauth_referral(pg_temp.uid(80),null),'unknown code');
select pg_temp.ok((select public.zagraj_claim_oauth_referral(pg_temp.uid(80),'NIEISTNIEJE123.'||code) from host),'new Google account attributed');
select pg_temp.ok(not (select public.zagraj_claim_oauth_referral(pg_temp.uid(80),code) from host),'second claim ignored');
select pg_temp.ok(not (select public.zagraj_claim_oauth_referral(pg_temp.uid(81),code) from host),'existing Google account refused');
select pg_temp.ok(not (select public.zagraj_claim_oauth_referral(pg_temp.uid(82),code) from host),'email account uses signup trigger only');
select pg_temp.ok(not (select public.zagraj_claim_oauth_referral(pg_temp.uid(60),code) from host),'self referral refused');
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(80)) in ('key','tokens'),'Google referral rewarded');
reset role;
-- Dotychczasowy gracz: cały katalog, od razu Żetony, a przy nowej grze Klucz zamiast darmowego miejsca.
select pg_temp.ok(public.zagraj_starters_free(pg_temp.uid(50))=0,'legacy has no starter slots');
insert into public.zagraj_game_entitlements(user_id,game_slug,source) select pg_temp.uid(50),'game-'||n,'legacy' from generate_series(1,5) n on conflict do nothing;
create temp table old as select public.zagraj_get_or_create_referral_code(pg_temp.uid(50)) as code;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(90),'n90@example.com',now(),jsonb_build_object('zagraj_referral_candidate',code) from old;
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(90))='tokens','legacy earns tokens');
insert into public.zagraj_catalog_games values('game-new','{"title":"New","isVisible":true}');
select pg_temp.ok(public.zagraj_check_host_access(pg_temp.uid(50),'game-new')='locked','new game is locked for legacy');
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(91),'n91@example.com',now(),jsonb_build_object('zagraj_referral_candidate',code) from old;
select pg_temp.ok(public.zagraj_process_referral(pg_temp.uid(91))='key' and public.zagraj_redeem_game_key(pg_temp.uid(50),'game-new')='unlocked','legacy key opens new game');

-- Ręczne ponowienie: tylko właściciel po weryfikacji dwuetapowej, z powodem i wpisem w dzienniku.
insert into public.zagraj_admin_members values(pg_temp.uid(60),'owner',true),(pg_temp.uid(50),'admin',true);
update public.zagraj_game_access_policy set overflow_tokens=0;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select pg_temp.uid(92),'n92@example.com',now(),jsonb_build_object('zagraj_referral_candidate',code) from old;
update public.zagraj_referrals set reward_attempts=8,reward_last_error='overflow_not_configured' where referred_id=pg_temp.uid(92);
update public.zagraj_referrals set created_at=now()-interval '2 hours' where referred_id=pg_temp.uid(92);
update auth.users set email_confirmed_at=now()-interval '2 hours' where id=pg_temp.uid(92);
set local role service_role;
select pg_temp.ok(public.zagraj_referral_admin_summary()->'monitoring' @> '{"same_mailbox_rejected":3,"confirmed_waiting_over_1h":1}','monitor counts duplicate aliases and stale confirmed referral');
select pg_temp.ok((public.zagraj_referral_admin_summary()->'monitoring'->>'referrals_24h')::bigint=(select count(*) from public.zagraj_referrals where created_at>=now()-interval '24 hours'),'recent referrals counted');
select pg_temp.ok((public.zagraj_referral_admin_summary()->'monitoring'->>'max_per_referrer_24h')::bigint=(select max(n) from (select count(*) n from public.zagraj_referrals where created_at>=now()-interval '24 hours' group by referrer_id) t),'peak per referrer counted');
select pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(public.zagraj_referral_admin_summary()->'monitoring') k)=array['active_referrers_24h','confirmed_waiting_over_1h','max_per_referrer_24h','referrals_24h','rewarded_24h','same_mailbox_rejected'],'monitor returns aggregate fields only');
reset role;
create temp table stuck as select id from public.zagraj_referrals where referred_id=pg_temp.uid(92);
grant select on stuck to authenticated;
create function pg_temp.retry(p_user uuid,p_aal text,p_reason text) returns text language plpgsql as $$
begin
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_user,'aal',p_aal)::text,true);
 return public.zagraj_referral_admin_retry((select id from stuck),p_reason);
exception when others then return sqlerrm; end $$;
grant execute on function pg_temp.retry(uuid,text,text) to authenticated;
set local role authenticated;
select pg_temp.ok(pg_temp.retry(pg_temp.uid(50),'aal2','Sprawdzone ręcznie')='OWNER_REQUIRED','admin role is not enough');
select pg_temp.ok(pg_temp.retry(pg_temp.uid(60),'aal1','Sprawdzone ręcznie')='MFA_REQUIRED','retry needs MFA');
select pg_temp.ok(pg_temp.retry(pg_temp.uid(60),'aal2','  ok ')='REASON_REQUIRED','retry needs a reason');
select pg_temp.ok(pg_temp.retry(pg_temp.uid(60),'aal2','Sprawdzone ręcznie')='overflow_not_configured','failed retry reports cause');
reset role;
select pg_temp.ok((select reward_attempts=8 and status in ('pending','qualified') from public.zagraj_referrals where referred_id=pg_temp.uid(92)),'failed retry stays for review');
update public.zagraj_game_access_policy set overflow_tokens=100;
set local role authenticated;
select pg_temp.ok(pg_temp.retry(pg_temp.uid(60),'aal2','Uzupełniona konfiguracja')='tokens','retry pays');
select pg_temp.ok(pg_temp.retry(pg_temp.uid(60),'aal2','Uzupełniona konfiguracja')='already_closed','retry never pays twice');
reset role;
select pg_temp.ok((public.zagraj_referral_admin_summary()->'monitoring'->>'confirmed_waiting_over_1h')::int=0,'successful retry clears stale count');
select pg_temp.ok((select count(*) from public.zagraj_admin_audit where action='referral.retry' and actor_id=pg_temp.uid(60) and after_state->>'reason' is not null)=2,'every executed retry is audited');
rollback;
