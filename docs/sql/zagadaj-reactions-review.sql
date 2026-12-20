-- Review only. Game-themed reaction catalog, one reaction per player/message.
begin;
create table public.zagadaj_reactions (
 message_id bigint not null references public.zagadaj_messages(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 emoji text not null check(emoji in ('🎮','🏆','🔥','🎯','🤡','💀','🧠','💰','🎲','🃏','🤯','😂')),
 primary key(message_id,user_id)
);
create index zagadaj_reactions_user_idx on public.zagadaj_reactions(user_id);
alter table public.zagadaj_reactions enable row level security;
revoke all on public.zagadaj_reactions from public,anon,authenticated;
grant select on public.zagadaj_reactions to authenticated;
create policy zagadaj_reactions_participant on public.zagadaj_reactions for select to authenticated using (
 coalesce((select auth.jwt())->>'is_anonymous','true')='false'
 and exists(select 1 from public.zagadaj_messages m where m.id=message_id)
);
create function public.zagadaj_set_reaction(p_message bigint,p_emoji text) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if p_emoji is not null and p_emoji not in ('🎮','🏆','🔥','🎯','🤡','💀','🧠','💰','🎲','🃏','🤯','😂') then raise exception 'Not allowed'; end if;
 select c.user_a,c.user_b into a,b from public.zagadaj_messages m join public.zagadaj_conversations c on c.id=m.conversation_id where m.id=p_message and me in(c.user_a,c.user_b);
 if not found then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if p_emoji is null then delete from public.zagadaj_reactions where message_id=p_message and user_id=me; return; end if;
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagadaj_settings s where s.user_id=case when me=a then b else a end and (s.contact_mode='everyone' or (s.contact_mode='friends' and exists(select 1 from public.zagraj_friendships f where f.user_a=a and f.user_b=b and f.status='accepted')))) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_reactions(message_id,user_id,emoji) values(p_message,me,p_emoji)
 on conflict(message_id,user_id) do update set emoji=excluded.emoji where zagadaj_reactions.emoji is distinct from excluded.emoji;
end $$;
revoke all on function public.zagadaj_set_reaction(bigint,text) from public,anon,authenticated;
grant execute on function public.zagadaj_set_reaction(bigint,text) to authenticated;
commit;
