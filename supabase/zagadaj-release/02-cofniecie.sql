-- zaGADAj: skrypt cofający migrację 01-migracja.sql.
-- Usuwa WYŁĄCZNIE obiekty utworzone przez komunikator (wiadomości, znajomi, powiadomienia,
-- reakcje, ramki profilu). Nie dotyka tabel gier ani player_profiles.
-- UWAGA: kasuje też wszystkie wiadomości wysłane po starcie. Uruchamiać tylko w razie awarii.
begin;
select cron.unschedule(jobid) from cron.job where jobname='zagadaj-cleanup-ephemeral';
do $$
declare r record;
begin
  if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='zagadaj_messages') then
    alter publication supabase_realtime drop table public.zagadaj_messages;
  end if;
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname in ('zagadaj_block_list','zagadaj_cleanup_ephemeral','zagadaj_enforce_contact','zagadaj_heartbeat','zagadaj_inbox','zagadaj_is_active','zagadaj_is_typing','zagadaj_limit_creation','zagadaj_mark_read','zagadaj_open','zagadaj_report','zagadaj_search','zagadaj_send','zagadaj_send_reply','zagadaj_set_block','zagadaj_set_mute','zagadaj_set_privacy','zagadaj_set_reaction','zagadaj_set_typing','zagadaj_share_activity','zagadaj_unread_count','zagraj_clear_friend_notices','zagraj_enforce_friend_request','zagraj_filter_notification','zagraj_friend_action','zagraj_friend_list','zagraj_my_reward_level','zagraj_notification_count','zagraj_notification_list','zagraj_notification_read','zagraj_notification_read_all','zagraj_notify_friend','zagraj_ranking_frames','zagraj_read_reward_unlock','zagraj_record_reward_unlocks','zagraj_select_profile_frame','zagraj_set_friend_discovery','zagraj_set_notification_preferences','zagraj_set_ranking_frame_visibility','zagraj_sync_reward_level','zagraj_visible_profile_frame','zagraj_visible_profile_frames') loop
    execute 'drop function if exists ' || r.sig || ' cascade';
  end loop;
  for r in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
           where n.nspname='public' and c.relkind='r' and c.relname in ('zagadaj_activity','zagadaj_blocks','zagadaj_conversations','zagadaj_messages','zagadaj_mutes','zagadaj_rate_events','zagadaj_reactions','zagadaj_read_state','zagadaj_reports','zagadaj_settings','zagadaj_typing','zagraj_friendships','zagraj_notification_preferences','zagraj_notifications','zagraj_profile_frame_catalog','zagraj_profile_frame_selection','zagraj_reaction_catalog','zagraj_reward_levels','zagraj_reward_unlock_events') loop
    execute format('drop table if exists public.%I cascade', r.relname);
  end loop;
end $$;
commit;
