begin;
alter table public.zagadaj_rate_events add column id bigint generated always as identity primary key;
commit;