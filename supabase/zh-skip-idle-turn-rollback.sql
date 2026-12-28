-- Cofnięcie zh-skip-idle-turn.sql. Aplikacja działa dalej, tylko bez oddawania kolejki.
begin;
drop function if exists public.skip_zh_turn(text,uuid,uuid);
drop function if exists app_private.skip_zh_turn_internal(text,uuid,uuid);
alter table app_private.zh_scores drop column if exists idle_skips;
commit;
