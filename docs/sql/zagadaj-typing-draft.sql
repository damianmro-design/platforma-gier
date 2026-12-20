-- REVIEW ONLY. Requires previous drafts.
begin;
create table public.zagadaj_typing (
 conversation_id uuid not null references public.zagadaj_conversations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 expires_at timestamptz not null,
 primary key(conversation_id,user_id)
);
alter table public.zagadaj_typing enable row level security;
revoke all on public.zagadaj_typing from public,anon,authenticated;
create function public.zagadaj_set_typing(p_conversation uuid,p_typing boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_typing is null then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagadaj_conversations c where c.id=p_conversation and me in(c.user_a,c.user_b)) then raise exception 'Not allowed'; end if;
 if not p_typing then delete from public.zagadaj_typing where conversation_id=p_conversation and user_id=me; return; end if;
 if not exists(select 1 from public.zagadaj_settings where user_id=me and share_activity and contact_mode='everyone') then return; end if;
 if exists(select 1 from public.zagadaj_conversations c join public.zagadaj_blocks b on (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a)) where c.id=p_conversation) then return; end if;
 insert into public.zagadaj_typing values(p_conversation,me,clock_timestamp()+interval '6 seconds')
 on conflict(conversation_id,user_id) do update set expires_at=excluded.expires_at where zagadaj_typing.expires_at<clock_timestamp()+interval '4 seconds';
end $$;
create function public.zagadaj_is_typing(p_conversation uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.zagadaj_conversations c join public.zagadaj_typing t on t.conversation_id=c.id join public.zagadaj_settings s on s.user_id=t.user_id
 where c.id=p_conversation and auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and t.user_id=case when c.user_a=auth.uid() then c.user_b else c.user_a end
 and t.expires_at>now() and s.share_activity and s.contact_mode='everyone'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a))))
$$;
revoke all on function public.zagadaj_set_typing(uuid,boolean),public.zagadaj_is_typing(uuid) from public,anon,authenticated;
grant execute on function public.zagadaj_set_typing(uuid,boolean),public.zagadaj_is_typing(uuid) to authenticated;
commit;
-- No draft text stored. Expired row cleanup, abuse testing and client integration pending.
