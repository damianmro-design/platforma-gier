-- REVIEW ONLY; requires zagadaj-foundation-draft.sql. Not deployed.
begin;
create function public.zagadaj_open(p_recipient uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a uuid; b uuid; cid uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_recipient is null or me=p_recipient then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.player_profiles where user_id=p_recipient) or not exists(select 1 from public.player_profiles where user_id=me) then raise exception 'Not allowed'; end if;
 a:=least(me,p_recipient); b:=greatest(me,p_recipient);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_conversations(user_a,user_b) values(a,b) on conflict(user_a,user_b) do nothing;
 select id into cid from public.zagadaj_conversations where user_a=a and user_b=b;
 return cid;
end $$;
create function public.zagadaj_send(p_conversation uuid,p_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a uuid; b uuid; mid bigint;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then raise exception 'Not allowed'; end if;
 select user_a,user_b into a,b from public.zagadaj_conversations where id=p_conversation and me in(user_a,user_b);
 if not found then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:sender:'||me::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if (select count(*) from public.zagadaj_messages where sender_id=me and created_at > clock_timestamp()-interval '1 minute') >= 20 then raise exception 'Rate limit'; end if;
 insert into public.zagadaj_messages(conversation_id,sender_id,body) values(p_conversation,me,btrim(p_body)) returning id into mid;
 return mid;
end $$;
create index zagadaj_sender_rate on public.zagadaj_messages(sender_id,created_at desc);
create function public.zagadaj_mark_read(p_conversation uuid,p_message bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or not exists(select 1 from public.zagadaj_conversations where id=p_conversation and me in(user_a,user_b)) or not exists(select 1 from public.zagadaj_messages where id=p_message and conversation_id=p_conversation) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_read_state(conversation_id,user_id,last_read_id) values(p_conversation,me,p_message) on conflict(conversation_id,user_id) do update set last_read_id=greatest(zagadaj_read_state.last_read_id,excluded.last_read_id);
end $$;
create function public.zagadaj_set_block(p_other uuid,p_block boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' or p_other is null or p_other=me or p_block is null then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(me,p_other)::text||':'||greatest(me,p_other)::text,0));
 if p_block then insert into public.zagadaj_blocks(blocker_id,blocked_id) values(me,p_other) on conflict do nothing;
 else delete from public.zagadaj_blocks where blocker_id=me and blocked_id=p_other; end if;
end $$;
revoke all on function public.zagadaj_open(uuid),public.zagadaj_send(uuid,text),public.zagadaj_mark_read(uuid,bigint),public.zagadaj_set_block(uuid,boolean) from public,anon,authenticated;
grant execute on function public.zagadaj_open(uuid),public.zagadaj_send(uuid,text),public.zagadaj_mark_read(uuid,bigint),public.zagadaj_set_block(uuid,boolean) to authenticated;
commit;
-- Release blockers: recipient privacy settings, conversation creation throttling,
-- reporting, realtime and multi-account authorization/concurrency tests.
