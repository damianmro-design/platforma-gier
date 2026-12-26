#!/usr/bin/env bash
# Testy SQL programu poleceń w jednorazowej, syntetycznej bazie. Nigdy na Supabase.
# Wymaga PGHOST/PGPORT/PGUSER/PGDATABASE wskazujących na pustą lokalną bazę.
set -euo pipefail
cd "$(dirname "$0")/.."
case "${PGHOST:-}" in 127.0.0.1|localhost|/tmp/*) ;; *) echo "Odmowa: PGHOST musi być lokalny." >&2; exit 1;; esac
run() { psql -X -q -o /dev/null -v ON_ERROR_STOP=1 "$@"; }
# Migracje jako właściciel bez superusera, tak jak rola postgres w Supabase.
as_owner() { PGOPTIONS="-c role=app_owner" run "$@"; }
run -f docs/sql/zagraj-referrals-isolated-fixture.sql
as_owner -f docs/sql/zagraj-referrals-consolidated-review.sql
as_owner -f docs/sql/zagraj-referrals-external-gate-review.sql
run -f docs/sql/zagraj-referrals-isolated-tests.sql
bash scripts/referral-sql-concurrency.sh
echo "Referral SQL: OK"
