-- zaGADAj: prawo do odpowiedzi.
-- Ustawienie prywatności odbiorcy decyduje, kto może ZACZĄĆ rozmowę z nim.
-- Kto sam napisał w rozmowie, może dostać w niej odpowiedź (i reakcję),
-- nawet jeśli ma "Nikt". Blokady nadal zatrzymują wszystko (sprawdzane w funkcjach wysyłki).
begin;
create or replace function public.zagadaj_enforce_contact() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid; sender uuid; a uuid; b uuid; mode text;
begin
 if TG_TABLE_NAME='zagadaj_conversations' then
 sender:=auth.uid(); a:=new.user_a; b:=new.user_b;
 else
 sender:=new.sender_id;
 select user_a,user_b into a,b from public.zagadaj_conversations where id=new.conversation_id;
 end if;
 if sender is null or a is null or b is null or sender not in(a,b) then raise exception 'Not allowed'; end if;
 recipient:=case when sender=a then b else a end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend:'||least(a,b)::text||':'||greatest(a,b)::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||recipient::text,0));
 if TG_TABLE_NAME='zagadaj_conversations' then
 -- Ponowne otwarcie istniejącej rozmowy niczego nie tworzy (insert ... on conflict do nothing).
 if exists(select 1 from public.zagadaj_conversations where user_a=a and user_b=b) then return new; end if;
 else
 -- Odbiorca sam pisał w tej rozmowie: wolno mu odpowiedzieć.
 if exists(select 1 from public.zagadaj_messages m where m.conversation_id=new.conversation_id and m.sender_id=recipient) then return new; end if;
 end if;
 select contact_mode into mode from public.zagadaj_settings where user_id=recipient;
 if mode='everyone' then return new; end if;
 if mode='friends' and exists(select 1 from public.zagraj_friendships where user_a=least(a,b) and user_b=greatest(a,b) and status='accepted') then return new; end if;
 raise exception 'Not allowed';
end $$;
revoke all on function public.zagadaj_enforce_contact() from public,anon,authenticated;
create or replace function public.zagadaj_set_reaction(p_message bigint,p_emoji text) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid; cid uuid; other uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if p_emoji is not null and not exists(select 1 from public.zagraj_reaction_catalog c where c.emoji=p_emoji and c.unlock_level<=coalesce((select verified_level from public.zagraj_reward_levels where user_id=me),1)) then raise exception 'Not allowed'; end if;
 select c.user_a,c.user_b,c.id into a,b,cid from public.zagadaj_messages m join public.zagadaj_conversations c on c.id=m.conversation_id where m.id=p_message and me in(c.user_a,c.user_b);
 if not found then raise exception 'Not allowed'; end if;
 other:=case when me=a then b else a end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 if p_emoji is null then delete from public.zagadaj_reactions where message_id=p_message and user_id=me; return; end if;
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagadaj_messages x where x.conversation_id=cid and x.sender_id=other)
 and not exists(select 1 from public.zagadaj_settings s where s.user_id=other and (s.contact_mode='everyone' or (s.contact_mode='friends' and exists(select 1 from public.zagraj_friendships f where f.user_a=a and f.user_b=b and f.status='accepted')))) then raise exception 'Not allowed'; end if;
 insert into public.zagadaj_reactions(message_id,user_id,emoji) values(p_message,me,p_emoji)
 on conflict(message_id,user_id) do update set emoji=excluded.emoji where zagadaj_reactions.emoji is distinct from excluded.emoji;
end $$;
revoke all on function public.zagadaj_set_reaction(bigint,text) from public,anon,authenticated;
grant execute on function public.zagadaj_set_reaction(bigint,text) to authenticated;
commit;
