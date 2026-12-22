begin;
alter policy friendship_participant on public.zagraj_friendships using (((select auth.uid())=user_a or (select auth.uid())=user_b) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
alter policy notification_owner on public.zagraj_notifications using (recipient_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
alter policy notification_preferences_owner on public.zagraj_notification_preferences using (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'true')='false');
commit;