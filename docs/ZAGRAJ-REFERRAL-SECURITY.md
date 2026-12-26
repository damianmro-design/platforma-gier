# Referral security contract — draft

No production migration or feature activation.

## Observed policies
Central database player_profiles has own-row SELECT, INSERT and UPDATE policies for authenticated. No policies returned for token ledger or catalog in the scoped query; this alone does not establish effective permissions. Platform database returned no policies for the scoped tables. Inspect relrowsecurity, grants, RPC privileges and function bodies before integration.

## Invariants
- Referral code unique, opaque, generated server-side; never an email or user identifier.
- One attribution per referred account; referrer differs from referred user. New non-anonymous account only; trusted signup attribution, no retroactive claims by existing accounts.
- Pending -> qualified -> rewarded or rejected; confirmed email of a new account; no game completion required. Never trust a client-supplied user ID.
- Reward transaction locks referrer and referral, uses unique source key, commits status and ledger together. Repeated and concurrent requests must be harmless.
- Key redemption locks owner, checks positive balance and eligible catalog slug, inserts unique entitlement and debit atomically. No direct client writes.
- Token bonuses use existing zagraj_token_ledger kind bonus, unique source key, same per-user locking convention. No parallel token balance.
- Hosting permission checked at every server-side room creation endpoint, including external engines. Joining remains unaffected. Feature disabled by default; existing access preserved until approved migration.
- Avoid public access to referral identities; expose only own aggregate and minimal history. No IP-based automatic rejection; shared household is legitimate.

## Acceptance tests (SQL parts: docs/sql/zagraj-referrals-isolated-tests.sql)
1. Self-referral rejected.
2. Existing account cannot claim attribution.
3. Anonymous account cannot qualify.
4. Unconfirmed email and test/bot game cannot qualify.
5. Duplicate/concurrent activation yields one reward.
6. Concurrent key spending cannot overdraw.
7. Duplicate unlock cannot debit twice.
8. User A cannot read private history or mutate rewards of B.
9. Direct API host creation respects entitlement when enabled; join remains available.
10. Disabled feature preserves current hosting behavior.
11. External engine failure does not fabricate completion or reward.
12. Existing token wallet reflects bonus once.

## Open decisions
Three starter titles, activation rule (registration vs verified activity), bonus amounts, grandfathering and catalog growth treatment require owner approval. Cross-project completion transport and all host entrypoints still require inspection. Test on isolated database before any production change.
