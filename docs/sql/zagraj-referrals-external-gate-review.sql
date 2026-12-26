-- REVIEW ONLY. Not part of the consolidated migration. Central database.
-- Polowanie na Milionera tworzy gry insertem do public.games w tej samej bazie, w której
-- są uprawnienia. Trigger obejmuje więc i akcję serwerową, i bezpośrednie wywołanie API.
-- Dołączanie i powrót do gry nie dodają wierszy do public.games, więc pozostają bez zmian.
begin;
create function public.zagraj_gate_polowanie_host()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_access text;
begin
 -- Tryb testowy pilnuje osobny trigger enforce_test_mode_owner.
 if new.is_test_mode then return new; end if;
 v_access:=public.zagraj_check_host_access(new.host_user_id,'polowanie-na-milionera');
 if v_access in ('allowed','gate_disabled') then return new; end if;
 raise exception 'ZAGRAJ_HOST_%',upper(v_access) using errcode='P0001';
end;
$$;
revoke all on function public.zagraj_gate_polowanie_host() from public,anon,authenticated;
create trigger zagraj_gate_polowanie_host before insert on public.games
 for each row execute function public.zagraj_gate_polowanie_host();
commit;
-- Przed włączeniem: silnik musi obsłużyć ZAGRAJ_HOST_LOCKED i ZAGRAJ_HOST_LOGIN_REQUIRED
-- (dziś pokazałby ogólny błąd) i przestać zakładać gry kontami anonimowymi.
-- Wycofanie: drop trigger zagraj_gate_polowanie_host on public.games;
