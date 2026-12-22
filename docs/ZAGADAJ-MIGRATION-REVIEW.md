# zaGADAj migration review manifest

Do not apply to production. Apply only to an isolated Supabase test project with matching player_profiles schema. Each draft is transactional; stop on first failure. Order verified against known dependencies, not executed.

1. `docs/sql/zagadaj-foundation-draft.sql` (blob 42acb7bed642871d425b97c2f2a9ade71f26e158)
2. `docs/sql/zagadaj-operations-draft.sql` (blob 15dc349648dc1a7f172ca5dd8c225e43132b2622)
3. `docs/sql/zagadaj-privacy-draft.sql` (blob 0ba7e762227efef991d3bb55cc90e0d04abba0a7)
4. `docs/sql/zagadaj-inbox-draft.sql` (blob 99d2f27af0000d9e74ae1d1f3536d67fda16c769)
5. `docs/sql/zagadaj-unread-draft.sql` (blob 6f9dcc3aa8942dfbbeb3d205f32fffc4aa979fa2)
6. `docs/sql/zagadaj-presence-draft.sql` (blob 333a962972abc0dbb5d76bb86c7887a16eecea7b)
7. `docs/sql/zagadaj-typing-draft.sql` (blob a56c06bbcc6390a8a66af4b68a923f3e06033168)
8. `docs/sql/zagadaj-friends-draft.sql` (blob 9c3fa6aa165566f2ca394042e54c47a306ecf93d)
9. `docs/sql/zagadaj-friend-list-draft.sql` (blob 5d555d9575be5294f36f12798eca237f6a96ce82)
10. `docs/sql/zagadaj-friend-privacy-draft.sql` (blob 88f633693ae533d16f5899bca24b4e127ec91ba1)
11. `docs/sql/zagadaj-search-privacy-draft.sql` (blob 953e87d727ed23000d2326175da38b7a943acbbf)
12. `docs/sql/zagadaj-discovery-draft.sql` (blob f749509279b10116f73a976020afbfe665e1cb27)
13. `docs/sql/zagadaj-block-friends-draft.sql` (blob ac34e35af25bbf0d6bfc49be32319702a35caa57)
14. `docs/sql/zagraj-notifications-draft.sql` (blob d9c18d4306a91ae49308bba3c2d024a9bed560ba)
15. `docs/sql/zagraj-notification-list-draft.sql` (blob 32b80d404336638fa5dfc1f5d4ecc301a6d17310)
16. `docs/sql/zagraj-notification-preferences-draft.sql` (blob 1a8b85d8996ff71af07ce8536dad8cf39f452e46)
17. `docs/sql/zagadaj-muted-unread-draft.sql` (blob fc1a5f963ab37898ae65e7d241614ac7504a5daf)

## Release gates

- Verify auth JWT claims and existing profile foreign keys.
- Fix durable request/open/search throttles and stale notification re-creation.
- Test account switching and stale asynchronous responses.
- Test anonymous, unrelated, participant, blocked and moderator access; verify direct writes denied.
- Verify realtime publication and authorization, concurrent sends/blocks/friend requests, retention and reporting workflow.
- Compile and run existing game regression tests before deployment.
