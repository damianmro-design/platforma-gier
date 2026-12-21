begin;
CREATE OR REPLACE FUNCTION public.zagraj_admin_set_staff(p_email text, p_role text, p_permissions text[] DEFAULT '{}'::text[], p_game_slugs text[] DEFAULT '{}'::text[], p_active boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor public.zagraj_admin_members%rowtype;
 target_user auth.users%rowtype;
 previous_row public.zagraj_admin_members%rowtype;
 normalized_email text := lower(trim(coalesce(p_email,'')));
 allowed_permissions constant text[] := array[
 'games.read','games.create','games.edit','games.publish','games.manage',
 'media.manage','users.read','users.moderate','analytics.read','progress.manage',
 'admin.read','admin.manage','settings.manage','audit.read','articles.read','articles.edit','articles.submit'
 ];
 clean_perms text[];
 clean_slugs text[];
begin
 select * into actor from public.zagraj_admin_members where user_id=auth.uid() and active;
 if actor.user_id is null or actor.role <> 'owner' then
  raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 if coalesce(auth.jwt()->>'aal','aal1') <> 'aal2' then
   raise exception 'MFA_REQUIRED' using errcode='42501';
 end if;
 if length(normalized_email)<3 or length(normalized_email)>320 then
  raise exception 'INVALID_EMAIL' using errcode='22023'; end if;
 if p_role not in ('admin','editor','author','moderator','analyst','support') then
  raise exception 'INVALID_ROLE' using errcode='22023'; end if;
 if coalesce(array_length(p_permissions,1),0)>30 or
    exists(select 1 from unnest(coalesce(p_permissions,'{}'::text[])) v where v<>all(allowed_permissions)) then
   raise exception 'INVALID_PERMISSIONS' using errcode='22023'; end if;
 if coalesce(array_length(p_game_slugs,1),0)>100 or
    exists(select 1 from unnest(coalesce(p_game_slugs,'{}'::text[])) v
           where v !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v)>80) then
   raise exception 'INVALID_GAME_SCOPE' using errcode='22023'; end if;
 select * into target_user from auth.users where lower(email)=normalized_email
   and email_confirmed_at is not null limit 1;
 if target_user.id is null then raise exception 'CONFIRMED_ACCOUNT_NOT_FOUND' using errcode='22023'; end if;
 select * into previous_row from public.zagraj_admin_members where user_id=target_user.id for update;
 if previous_row.role='owner' then raise exception 'OWNER_IMMUTABLE' using errcode='42501'; end if;
 clean_perms:=array(select distinct v from unnest(coalesce(p_permissions,'{}'::text[])) v order by v);
 clean_slugs:=array(select distinct v from unnest(coalesce(p_game_slugs,'{}'::text[])) v order by v);
 insert into public.zagraj_admin_members(user_id,role,permissions,game_slugs,active,granted_by)
 values(target_user.id,p_role,clean_perms,clean_slugs,p_active,auth.uid())
 on conflict(user_id) do update set role=excluded.role,permissions=excluded.permissions,
 game_slugs=excluded.game_slugs,active=excluded.active,
 granted_by=excluded.granted_by,updated_at=now();
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,before_state,after_state)
 values(auth.uid(),'staff.upsert','admin_member',target_user.id::text,
 case when previous_row.user_id is null then null else jsonb_build_object(
  'role',previous_row.role,'active',previous_row.active,
  'permissions',previous_row.permissions,'gameSlugs',previous_row.game_slugs) end,
 jsonb_build_object('role',p_role,'active',p_active,'permissions',clean_perms,'gameSlugs',clean_slugs));
 return jsonb_build_object('ok',true,'userId',target_user.id);
end; $function$;
CREATE OR REPLACE FUNCTION public.zagraj_articles_admin_list()
 RETURNS SETOF zagraj_seo_articles
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and (role='owner' or 'articles.read'=any(permissions))) then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 return query select a.* from public.zagraj_seo_articles a order by a.updated_at desc;
end $function$;
CREATE OR REPLACE FUNCTION public.zagraj_articles_history(p_slug text)
 RETURNS SETOF zagraj_seo_article_history
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and (role='owner' or 'articles.read'=any(permissions))) then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 return query select h.* from public.zagraj_seo_article_history h where h.article_slug=p_slug order by h.revision desc;
end $function$;
CREATE OR REPLACE FUNCTION public.zagraj_articles_save_draft(p_slug text, p_expected_revision integer, p_data jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and (role='owner' or 'articles.edit'=any(permissions))) then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug)>120 or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>200000 then raise exception 'INVALID_ARTICLE'; end if;
 if p_expected_revision=0 then
 insert into public.zagraj_seo_articles(slug,draft) values(p_slug,p_data) on conflict do nothing returning revision into r;
 else
 update public.zagraj_seo_articles set draft=p_data,draft_state='draft',revision=revision+1,updated_at=now() where slug=p_slug and revision=p_expected_revision returning revision into r;
 end if;
 if r is null then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'article.draft.save','article',p_slug,jsonb_build_object('revision',r));
 return r;
end $function$;
CREATE OR REPLACE FUNCTION public.zagraj_articles_submit(p_slug text, p_expected_revision integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r integer;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and (role='owner' or 'articles.submit'=any(permissions))) then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 update public.zagraj_seo_articles set draft_state='submitted',revision=revision+1,updated_at=now() where slug=p_slug and revision=p_expected_revision and draft_state='draft' returning revision into r;
 if r is null then raise exception 'ARTICLE_REVISION_CONFLICT' using errcode='40001'; end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,after_state) values(auth.uid(),'article.submit','article',p_slug,jsonb_build_object('revision',r));
 return r;
end $function$;
commit;
