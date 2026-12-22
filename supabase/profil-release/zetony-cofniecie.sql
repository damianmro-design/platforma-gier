-- Cofnięcie żetonów (projekt auth ggxfccvrswbnxfuavnht). Usuwa salda i historię żetonów.
drop function if exists public.zagraj_my_tokens();
drop function if exists public.zagraj_credit_tokens(uuid,jsonb,integer,integer);
drop table if exists public.zagraj_token_progress;
drop table if exists public.zagraj_token_ledger;
