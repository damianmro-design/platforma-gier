-- „Mój Graś”: pole awatara profilu przyjmuje też tekst „gras:...”. Baza: ggxfccvrswbnxfuavnht.
-- W pokojach gier zostają klasyczne awatary (aplikacja zamienia Grasia na avatar-01 przy dołączaniu).
alter table public.player_profiles drop constraint if exists player_profiles_avatar_check;
alter table public.player_profiles add constraint player_profiles_avatar_check check (
  avatar is null
  or avatar in ('avatar-01','avatar-02','avatar-03','avatar-04','avatar-05','avatar-06','avatar-07','avatar-08','avatar-09','avatar-10',
                'avatar-11','avatar-12','avatar-13','avatar-14','avatar-15','avatar-16','avatar-17','avatar-18','avatar-19','avatar-20')
  or avatar ~ '^gras:[a-z0-9.]{3,160}$'
);

create or replace function public.save_my_partyplay_profile(p_display_name text, p_avatar text default null)
returns table(display_name text, avatar text, created_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path to '' as $function$
declare
  v_user_id uuid;
  v_display_name text;
  v_avatar text;
begin
  v_user_id := auth.uid();
  if v_user_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = true then raise exception 'PERMANENT_ACCOUNT_REQUIRED'; end if;

  v_display_name := trim(coalesce(p_display_name, ''));
  v_avatar := nullif(trim(coalesce(p_avatar, '')), '');

  if char_length(v_display_name) < 1 then raise exception 'DISPLAY_NAME_REQUIRED'; end if;
  if char_length(v_display_name) > 80 then raise exception 'DISPLAY_NAME_TOO_LONG'; end if;

  if v_avatar is not null
     and v_avatar not in ('avatar-01','avatar-02','avatar-03','avatar-04','avatar-05','avatar-06','avatar-07','avatar-08','avatar-09','avatar-10',
                          'avatar-11','avatar-12','avatar-13','avatar-14','avatar-15','avatar-16','avatar-17','avatar-18','avatar-19','avatar-20')
     and v_avatar !~ '^gras:[a-z0-9.]{3,160}$' then
    raise exception 'INVALID_AVATAR';
  end if;

  insert into public.player_profiles (user_id, display_name, avatar)
  values (v_user_id, v_display_name, v_avatar)
  on conflict (user_id) do update set display_name = excluded.display_name, avatar = excluded.avatar;

  return query select pp.display_name, pp.avatar, pp.created_at, pp.updated_at from public.player_profiles pp where pp.user_id = v_user_id;
end;
$function$;
