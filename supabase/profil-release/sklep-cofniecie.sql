-- Cofnięcie sklepu (projekt auth). Najpierw przywróć poprzednią funkcję profilu:
--   uruchom ponownie docs/sql/zagraj-public-profile.sql (tylko część z zagraj_public_profile).
drop function if exists public.zagraj_shop_state();
drop function if exists public.zagraj_hide_gift(bigint);
drop function if exists public.zagraj_send_gift(uuid,text);
drop function if exists public.zagraj_shop_set_cover(text);
drop function if exists public.zagraj_shop_buy(text);
drop function if exists public.zagraj_spend_tokens(uuid,integer,text,text);
drop function if exists public.zagraj_require_player();
drop table if exists public.zagraj_gifts;
drop table if exists public.zagraj_profile_cover;
drop table if exists public.zagraj_shop_owned;
drop table if exists public.zagraj_shop_items;
