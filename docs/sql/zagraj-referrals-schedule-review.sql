-- REVIEW ONLY. Uruchomić dopiero po migracji i zgodzie właściciela. Bez kosztów:
-- pg_cron działa już w centralnej bazie, więc nie trzeba crona Vercel ani sekretu HTTP.
-- Przy wyłączonych flagach funkcja kończy się od razu wynikiem enabled=false.
select cron.schedule('zagraj-referral-rewards','*/5 * * * *',$$select public.zagraj_process_referral_batch(50)$$);
-- Kontrola: select status,return_message,start_time from cron.job_run_details
--  where jobid=(select jobid from cron.job where jobname='zagraj-referral-rewards') order by start_time desc limit 10;
-- Wycofanie: select cron.unschedule('zagraj-referral-rewards');
