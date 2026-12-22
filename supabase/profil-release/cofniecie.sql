-- Cofnięcie profilu publicznego. Usuwa tylko nowe obiekty (opisy i nastroje graczy zostaną usunięte).
-- Projekt auth (ggxfccvrswbnxfuavnht):
drop function if exists public.zagraj_public_profile(uuid);
drop function if exists public.zagraj_my_profile_bio();
drop function if exists public.zagraj_set_profile_bio(text,text,text,text);
drop function if exists public.zagraj_profile_text_ok(text);
drop table if exists public.zagraj_profile_bio;
-- Projekt platforma-gier (glcjetxskjnlbeegirln), uruchomić osobno:
-- drop function if exists public.get_partyplay_public_stats(uuid);
-- drop function if exists app_private.get_partyplay_public_stats_internal(uuid);
