-- Run only after consolidated migration in isolated test DB.
do $$
declare t text; f record; n integer:=0;
begin
 foreach t in array array['zagadaj_conversations','zagadaj_messages','zagadaj_blocks','zagadaj_read_state','zagadaj_settings','zagadaj_reports','zagadaj_activity','zagadaj_mutes','zagadaj_typing','zagraj_friendships','zagraj_notifications','zagraj_notification_preferences','zagadaj_rate_events'] loop
 if not exists(select 1 from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='public' and c.relname=t and c.relrowsecurity) then raise exception 'Missing RLS: %',t; end if;
 if has_table_privilege('anon','public.'||t,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') or has_table_privilege('authenticated','public.'||t,'INSERT,UPDATE,DELETE,TRUNCATE') then raise exception 'Unexpected table privilege: %',t; end if;
 end loop;
 foreach t in array array['zagadaj_reports','zagadaj_activity','zagadaj_typing','zagraj_notifications','zagadaj_rate_events'] loop
 if has_table_privilege('authenticated','public.'||t,'SELECT') then raise exception 'Unexpected direct read: %',t; end if;
 end loop;
 for f in select p.oid,p.proname,p.prosecdef,p.proconfig from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and (p.proname like 'zagadaj\_%' escape '\' or p.proname in ('zagraj_friend_action','zagraj_friend_list','zagraj_set_friend_discovery','zagraj_enforce_friend_request','zagraj_notify_friend','zagraj_notification_read','zagraj_notification_list','zagraj_notification_count','zagraj_notification_read_all','zagraj_set_notification_preferences','zagraj_filter_notification','zagraj_clear_friend_notices')) loop
 n:=n+1;
 if has_function_privilege('anon',f.oid,'EXECUTE') then raise exception 'Anonymous RPC: %',f.proname; end if;
 if f.prosecdef and not coalesce(f.proconfig @> array['search_path=""'],false) then raise exception 'Unsafe search_path: %',f.proname; end if;
 end loop;
 if n<29 then raise exception 'Incomplete RPC inventory: %',n; end if;
end $$;
-- These catalog assertions do not replace multi-user behavioral tests.
