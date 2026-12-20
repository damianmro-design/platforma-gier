-- REVIEW ONLY. Do not execute in production before authorization tests.
begin;
create table public.zagadaj_conversations (
 id uuid primary key default gen_random_uuid(),
 user_a uuid not null references auth.users(id) on delete cascade,
 user_b uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 check (user_a < user_b),
 unique(user_a,user_b)
);
create table public.zagadaj_messages (
 id bigint generated always as identity primary key,
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index zagadaj_messages_history on public.zagadaj_messages(conversation_id,id desc);
create index zagadaj_conversations_b on public.zagadaj_conversations(user_b);
create table public.zagadaj_blocks (
 blocker_id uuid not null references auth.users(id) on delete cascade,
 blocked_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id),
 check(blocker_id <> blocked_id)
);
create table public.zagadaj_read_state (
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 last_read_id bigint not null default 0 check(last_read_id >= 0),
 primary key(conversation_id,user_id)
);
alter table public.zagadaj_conversations enable row level security;
alter table public.zagadaj_messages enable row level security;
alter table public.zagadaj_blocks enable row level security;
alter table public.zagadaj_read_state enable row level security;
revoke all on public.zagadaj_conversations,public.zagadaj_messages,public.zagadaj_blocks,public.zagadaj_read_state from public,anon,authenticated;
grant select on public.zagadaj_conversations,public.zagadaj_messages,public.zagadaj_blocks,public.zagadaj_read_state to authenticated;
create policy zagadaj_conversation_read on public.zagadaj_conversations for select to authenticated using (
 (select auth.uid()) in (user_a,user_b) and coalesce((select auth.jwt()->>'is_anonymous'),'true') = 'false'
);
create policy zagadaj_message_read on public.zagadaj_messages for select to authenticated using (
 exists(select 1 from public.zagadaj_conversations c where c.id = conversation_id)
);
create policy zagadaj_block_read on public.zagadaj_blocks for select to authenticated using (
 blocker_id = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true') = 'false'
);
create policy zagadaj_read_state_read on public.zagadaj_read_state for select to authenticated using (
 user_id = (select auth.uid()) and exists(select 1 from public.zagadaj_conversations c where c.id = conversation_id)
);
-- Intentionally no client write grants. Server-side operations, privacy checks,
-- blocking, rate limits, reports and realtime publication require separate review.
commit;
