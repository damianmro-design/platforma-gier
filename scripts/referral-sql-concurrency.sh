#!/usr/bin/env bash
# Prawdziwie równoległe połączenia: klucze, nagrody i workery. Tylko baza syntetyczna.
set -euo pipefail
q() { psql -X -q -A -t -v ON_ERROR_STOP=1 -c "$1"; }
sr() { PGOPTIONS="-c role=service_role" q "$1"; }
want() { [ "$1" = "$2" ] || { echo "FAILED: $3: $1, oczekiwano $2" >&2; exit 1; }; }
A=00000000-0000-0000-0000-0000000000a1
q "update public.zagraj_game_access_policy set capture_enabled=true,rewards_enabled=true,starter_slots=0,open_slugs=array['game-1','game-2','game-3'],overflow_tokens=100;
insert into auth.users(id,email_confirmed_at) values('$A',now());"
code=$(sr "select public.zagraj_get_or_create_referral_code('$A')")
q "insert into auth.users(id,email_confirmed_at,raw_user_meta_data) select ('00000000-0000-0000-0001-'||lpad(n::text,12,'0'))::uuid,now(),jsonb_build_object('zagraj_referral_candidate','$code') from generate_series(1,12) n"
# To samo polecenie z 8 połączeń naraz.
for _ in $(seq 8); do sr "select public.zagraj_process_referral('00000000-0000-0000-0001-000000000001')" & done | sort | uniq -c | sed 's/^ *//' > /tmp/referral-race.txt; wait
want "$(tr '\n' ' ' < /tmp/referral-race.txt)" "7 already_rewarded 1 key " "nagroda za to samo polecenie"
# Jeden Klucz, dwie różne gry, 8 prób naraz.
for i in $(seq 8); do sr "select public.zagraj_redeem_game_key('$A','game-$((4 + i % 2))')" & done > /tmp/referral-race.txt; wait
want "$(grep -c '^unlocked$' /tmp/referral-race.txt)" 1 "wydanie jednego Klucza"
want "$(q "select sum(amount) from public.zagraj_referral_key_ledger where user_id='$A'")" 0 "saldo Kluczy"
# Workery i pojedyncze rozliczenia różnych poleceń jednego gracza jednocześnie.
for _ in $(seq 4); do sr "select public.zagraj_process_referral_batch(25)" & done > /dev/null
for n in $(seq 2 9); do sr "select public.zagraj_process_referral('00000000-0000-0000-0001-$(printf %012d "$n")')" & done > /dev/null
wait
sr "select public.zagraj_process_referral_batch(25)" > /dev/null
want "$(q "select count(*) from public.zagraj_referrals where status='rewarded'")" 12 "wszystkie polecenia rozliczone"
want "$(q "select count(*) from public.zagraj_referral_key_ledger where amount=1")" 2 "dokładnie tyle Kluczy, ile gier do odblokowania"
want "$(q "select sum(amount) from public.zagraj_token_ledger where user_id='$A'")" 1000 "10 pozostałych nagród w Żetonach"
# Jedno wolne miejsce, dwie gry naraz: gracz dostaje tylko jedną.
q "update public.zagraj_game_access_policy set starter_slots=1,open_slugs='{}'"
B=00000000-0000-0000-0001-000000000001
for i in $(seq 8); do sr "select public.zagraj_claim_starter_game('$B','game-$((1 + i % 4))')" & done > /tmp/referral-race.txt; wait
want "$(grep -c '^unlocked$' /tmp/referral-race.txt)" 1 "jedno wolne miejsce"
# Dwa różne konta polecające, dwa aliasy tej samej skrzynki i równoległe rozliczenia.
code_b=$(sr "select public.zagraj_get_or_create_referral_code('$B')")
C=00000000-0000-0000-0001-000000000021
D=00000000-0000-0000-0001-000000000022
q "insert into auth.users(id,email,email_confirmed_at,created_at,raw_user_meta_data) values
('$C','parallel.alias@gmail.com',now()-interval '2 minutes',now()-interval '5 minutes',jsonb_build_object('zagraj_referral_candidate','$code')),
('$D','parallelalias+2@googlemail.com',now()-interval '1 minute',now()-interval '5 minutes',jsonb_build_object('zagraj_referral_candidate','$code_b'))"
race=$(mktemp -d)
trap 'rm -rf "$race"' EXIT
sr "select public.zagraj_process_referral('$C')" > "$race/first" & first=$!
sr "select public.zagraj_process_referral('$D')" > "$race/second" & second=$!
wait "$first"
wait "$second"
grep -Eq '^(key|tokens)$' "$race/first"
want "$(cat "$race/second")" rejected_same_mailbox "równoległy alias nie daje nagrody"
want "$(q "select count(*) from public.zagraj_referrals where referred_id in ('$C','$D') and status='rewarded'")" 1 "jedna nagroda na skrzynkę między polecającymi"
echo "Współbieżność: OK"
