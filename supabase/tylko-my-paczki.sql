-- Tylko My: wybór paczki pytań dla pokoju (klasyczna albo walentynki).
-- Baza pokoi (glcjetxskjnlbeegirln). Uruchamiać dopiero po zgodzie właściciela, PRZED publikacją strony.
-- Zgodne wstecz: pokój bez wpisu gra paczkę klasyczną.
begin;
-- Nie ustawiaj się w kolejce przed graczami: gdy tabela jest zajęta, przerwij i spróbuj później.
set local lock_timeout = '1s';

create table if not exists app_private.tm_room_config(
  room_id uuid primary key references app_private.platform_rooms(id) on delete cascade,
  pack text not null check (pack in ('klasyczna','walentynki'))
);
alter table app_private.tm_room_config enable row level security;
revoke all on app_private.tm_room_config from public, anon, authenticated;

create or replace function public.configure_tm_room(p_code text, p_host_token uuid, p_pack text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare target_id uuid;
begin
  if p_pack is null or p_pack not in ('klasyczna','walentynki') then return false; end if;
  select id into target_id from app_private.platform_rooms
  where code=upper(btrim(p_code)) and host_token=p_host_token and game_slug='tylko-my'
    and status='lobby' and expires_at>now();
  if target_id is null then return false; end if;
  insert into app_private.tm_room_config(room_id,pack) values(target_id,p_pack)
  on conflict(room_id) do update set pack=excluded.pack;
  return true;
end;
$$;

create or replace function public.get_tm_room_pack(p_code text)
returns text language sql stable security definer set search_path to '' as $$
  select coalesce((
    select c.pack from app_private.platform_rooms r
    join app_private.tm_room_config c on c.room_id=r.id
    where r.code=upper(btrim(p_code)) and r.game_slug='tylko-my' and r.expires_at>now()
  ),'klasyczna');
$$;

revoke all on function public.configure_tm_room(text,uuid,text) from public;
revoke all on function public.get_tm_room_pack(text) from public;
grant execute on function public.configure_tm_room(text,uuid,text) to anon, authenticated, service_role;
grant execute on function public.get_tm_room_pack(text) to anon, authenticated, service_role;

commit;
