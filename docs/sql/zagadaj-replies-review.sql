-- Review only: apply after MVP and performance migrations.
begin;
alter table public.zagadaj_messages add column reply_to_id bigint;
alter table public.zagadaj_messages add constraint zagadaj_message_conversation_id_unique unique(conversation_id,id);
alter table public.zagadaj_messages add constraint zagadaj_reply_same_conversation foreign key(conversation_id,reply_to_id) references public.zagadaj_messages(conversation_id,id) on delete set null (reply_to_id);
create index zagadaj_reply_lookup on public.zagadaj_messages(conversation_id,reply_to_id) where reply_to_id is not null;
create function public.zagadaj_send_reply(p_conversation uuid,p_body text,p_reply bigint) returns bigint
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
 if p_reply is null or not exists(select 1 from public.zagadaj_messages where id=p_reply and conversation_id=p_conversation) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_messages(conversation_id,sender_id,body,reply_to_id) values(p_conversation,me,btrim(p_body),p_reply) returning id into mid;
 return mid;
end $$;

revoke all on function public.zagadaj_send_reply(uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.zagadaj_send_reply(uuid,text,bigint) to authenticated;
commit;
