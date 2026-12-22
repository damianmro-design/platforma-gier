-- Zastosowane 2026-12-22 (decyzja właściciela): zaproszenia do znajomych zawsze włączone,
-- wyszukiwarka zaGADAj pokazuje wszystkich graczy poza zablokowanymi. Treść jak w migracji
-- zagraj_friend_requests_always_on w Supabase.
create or replace function public.zagraj_enforce_friend_request()
 returns trigger language plpgsql security definer set search_path to '' as $function$
begin
 return new;
end $function$;
