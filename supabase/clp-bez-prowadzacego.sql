-- „Co Wy na to?” bez prowadzącego (baza pokoi). Uruchamiać PO clp-tryb-szybki.sql.
-- Twórca pokoju gra jak wszyscy; tempo prowadzi Graś na telefonie twórcy (te same akcje co prowadzący).
alter table app_private.clp_room_config
  add column if not exists play_mode text not null default 'host'
  check (play_mode in ('host','auto'));

create or replace function app_private.configure_clp_play_mode_internal(p_code text, p_host_token uuid, p_play_mode text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare target_id uuid;
begin
  if p_play_mode is null or p_play_mode not in ('host','auto') then return false; end if;
  select id into target_id from app_private.platform_rooms
  where code=upper(trim(p_code)) and host_token=p_host_token and game_slug='co-ludzie-powiedza'
    and status='lobby' and expires_at>now()
  limit 1;
  if target_id is null then return false; end if;
  update app_private.clp_room_config set play_mode=p_play_mode where room_id=target_id;
  return found;
end $$;

create or replace function public.configure_clp_play_mode(p_code text, p_host_token uuid, p_play_mode text)
returns boolean language sql security definer set search_path to '' as $$
  select app_private.configure_clp_play_mode_internal(p_code, p_host_token, p_play_mode);
$$;

create or replace function public.get_clp_play_mode(p_code text)
returns text language sql stable security definer set search_path to '' as $$
  select coalesce((select c.play_mode from app_private.clp_room_config c
    join app_private.platform_rooms r on r.id=c.room_id
    where r.code=upper(trim(p_code)) and r.game_slug='co-ludzie-powiedza' limit 1),'host');
$$;

revoke all on function app_private.configure_clp_play_mode_internal(text,uuid,text) from public, anon, authenticated;
revoke all on function public.configure_clp_play_mode(text,uuid,text) from public;
revoke all on function public.get_clp_play_mode(text) from public;
grant execute on function public.configure_clp_play_mode(text,uuid,text) to anon, authenticated, service_role;
grant execute on function public.get_clp_play_mode(text) to anon, authenticated, service_role;
