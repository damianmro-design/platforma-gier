# zaGADAj

Status: development only; no production migration applied.

## MVP
Authenticated private text conversations, message history, unread counts, blocking and reporting. Group chat, invitations, presence and attachments follow after MVP. No XP or token charges.

## Architecture
Central platform module; reuse verified platform auth identity, never game-room nickname as identity. Candidate database has player_profiles(user_id uuid, display_name, avatar), but production connection and auth linkage must be verified before migration. Proposed tables: zagadaj_conversations, zagadaj_members, zagadaj_messages, zagadaj_blocks, zagadaj_reports, zagadaj_settings.

## Security gates
- Default deny; RLS on every exposed table; authenticated participant-only reads.
- Sender identity derived from authenticated session, never trusted from client payload.
- Conversation creation must enforce recipient privacy and blocking; sending must recheck blocks server-side.
- No anonymous access, no public message feed, no default admin access to private content.
- Reports disclose only explicitly reported content to authorized moderators.
- Rate limits, bounded text length, pagination, safe text rendering, no attachments in MVP.
- Realtime subscriptions must respect membership; test unauthorized subscriptions and revoked membership.
- Define retention/deletion policy before launch; no claim of end-to-end encryption.
- In-game restrictions require authoritative game state and cannot prevent communication outside zaGRAj.

## Release gates
Verify actual production Supabase reference, auth foreign keys and friendship model. Review current Supabase docs. Build migration on isolated environment, test with two participants and an unrelated account, blocked account and anonymous session. Test existing games and production build. Merge only after verification.
