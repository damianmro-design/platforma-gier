-- Requires the existing admin members, audit and automation settings tables.
-- Enabling the worker is intentionally not exposed by this API.
create schema if not exists zagraj_seo_settings_private;
revoke all on schema zagraj_seo_settings_private from public, anon, service_role;
grant usage on schema zagraj_seo_settings_private to authenticated;

create or replace function zagraj_seo_settings_private.read_settings()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s public.zagraj_seo_automation_settings%rowtype;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and (role='owner' or 'articles.read'=any(permissions))) then
  raise exception 'FORBIDDEN' using errcode='42501';
 end if;
 select * into strict s from public.zagraj_seo_automation_settings where singleton;
 return to_jsonb(s);
end $$;

create or replace function zagraj_seo_settings_private.change_settings(p_week integer,p_seasonal boolean,p_refresh boolean,p_expected_at timestamptz,p_pause boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare old_s public.zagraj_seo_automation_settings%rowtype;
declare new_s public.zagraj_seo_automation_settings%rowtype;
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then
  raise exception 'FORBIDDEN' using errcode='42501';
 end if;
 if coalesce(auth.jwt()->>'aal','') <> 'aal2' then raise exception 'OWNER_MFA_REQUIRED' using errcode='42501'; end if;
 if p_pause is null then raise exception 'INVALID_SETTINGS'; end if;
 if p_pause then
  -- Same transaction lock as the planned publication tick.
  perform pg_advisory_xact_lock(726104,1);
 end if;
 select * into strict old_s from public.zagraj_seo_automation_settings where singleton for update;
 if p_pause then
  update public.zagraj_seo_automation_settings set enabled=false,updated_at=clock_timestamp() where singleton returning * into new_s;
 else
  if p_week is null or p_week not between 1 and 5 or p_seasonal is null or p_refresh is null then raise exception 'INVALID_SETTINGS'; end if;
  if p_expected_at is distinct from old_s.updated_at then raise exception 'SETTINGS_CONFLICT'; end if;
  update public.zagraj_seo_automation_settings set articles_per_week=p_week,seasonal_content=p_seasonal,refresh_existing=p_refresh,updated_at=clock_timestamp() where singleton returning * into new_s;
 end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,before_state,after_state)
 values(auth.uid(),case when p_pause then 'seo.automation.pause' else 'seo.automation.configure' end,'seo_settings','singleton',to_jsonb(old_s),to_jsonb(new_s));
 return to_jsonb(new_s);
end $$;

create or replace function public.zagraj_seo_settings_read()
returns jsonb language sql stable security invoker set search_path='' as $$
 select zagraj_seo_settings_private.read_settings();
$$;
create or replace function public.zagraj_seo_settings_update(p_week integer,p_seasonal boolean,p_refresh boolean,p_expected_at timestamptz)
returns jsonb language sql security invoker set search_path='' as $$
 select zagraj_seo_settings_private.change_settings(p_week,p_seasonal,p_refresh,p_expected_at,false);
$$;
create or replace function public.zagraj_seo_settings_pause()
returns jsonb language sql security invoker set search_path='' as $$
 select zagraj_seo_settings_private.change_settings(null,null,null,null,true);
$$;
revoke all on function zagraj_seo_settings_private.read_settings(),zagraj_seo_settings_private.change_settings(integer,boolean,boolean,timestamptz,boolean),public.zagraj_seo_settings_read(),public.zagraj_seo_settings_update(integer,boolean,boolean,timestamptz),public.zagraj_seo_settings_pause() from public,anon,authenticated,service_role;
grant execute on function zagraj_seo_settings_private.read_settings(),zagraj_seo_settings_private.change_settings(integer,boolean,boolean,timestamptz,boolean),public.zagraj_seo_settings_read(),public.zagraj_seo_settings_update(integer,boolean,boolean,timestamptz),public.zagraj_seo_settings_pause() to authenticated;
