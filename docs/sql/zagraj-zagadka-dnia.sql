-- Zagadka dnia: hasło dnia, seria dni i żetony. Baza: ggxfccvrswbnxfuavnht.
create table if not exists public.zagraj_daily_puzzles(
  day date primary key,
  category text not null check (char_length(category) between 1 and 40),
  answer text not null check (char_length(answer) between 2 and 60)
);
create table if not exists public.zagraj_daily_plays(
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  guessed text not null default '',
  phrase_misses integer not null default 0,
  mistakes integer not null default 0,
  solved boolean not null default false,
  finished_at timestamptz,
  primary key (user_id, day)
);
create table if not exists public.zagraj_daily_streaks(
  user_id uuid primary key references auth.users(id) on delete cascade,
  current integer not null default 0,
  best integer not null default 0,
  last_day date
);
alter table public.zagraj_daily_puzzles enable row level security;
alter table public.zagraj_daily_plays enable row level security;
alter table public.zagraj_daily_streaks enable row level security;
revoke all on public.zagraj_daily_puzzles, public.zagraj_daily_plays, public.zagraj_daily_streaks from anon, authenticated;

create or replace function public.zagraj_daily_eval(p_answer text, p_guessed text, out mask text, out wrong integer, out complete boolean)
language plpgsql immutable set search_path = '' as $$
declare i integer; ch text;
begin
  mask := ''; complete := true;
  for i in 1..char_length(p_answer) loop
    ch := substr(p_answer, i, 1);
    if ch ~ '[A-ZĄĆĘŁŃÓŚŹŻ]' then
      if position(ch in p_guessed) > 0 then mask := mask || ch; else mask := mask || '_'; complete := false; end if;
    else mask := mask || ch; end if;
  end loop;
  select count(*) into wrong from regexp_split_to_table(p_guessed, '') c where c <> '' and position(c in p_answer) = 0;
end $$;
revoke all on function public.zagraj_daily_eval(text, text) from public, anon, authenticated;

create or replace function public.zagraj_daily_puzzle_for(p_day date, out number integer, out category text, out answer text)
language plpgsql stable security definer set search_path = '' as $$
declare n integer;
begin
  number := p_day - date '2026-12-25';
  select p.category, p.answer into category, answer from public.zagraj_daily_puzzles p where p.day = p_day;
  if not found then
    select count(*) into n from public.zagraj_daily_puzzles;
    if n = 0 then return; end if;
    select p.category, p.answer into category, answer from public.zagraj_daily_puzzles p order by p.day offset ((greatest(number, 1) - 1) % n) limit 1;
  end if;
end $$;
revoke all on function public.zagraj_daily_puzzle_for(date) from public, anon, authenticated;

-- Zapowiedź na sociale i obrazek: numer, kategoria i puste pola (bez odpowiedzi).
create or replace function public.zagraj_daily_teaser()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_day date := (now() at time zone 'Europe/Warsaw')::date; p record;
begin
  select * into p from public.zagraj_daily_puzzle_for(v_day);
  if p.answer is null then return jsonb_build_object('available', false); end if;
  return jsonb_build_object('available', true, 'number', p.number, 'day', v_day, 'category', p.category,
    'mask', (select e.mask from public.zagraj_daily_eval(p.answer, '') e));
end $$;
grant execute on function public.zagraj_daily_teaser() to anon, authenticated;

-- Stan i ruchy. Zalogowani: stan w bazie, seria i żetony. Goście: stan podaje przeglądarka, nic nie jest zapisywane.
create or replace function public.zagraj_daily(p_letter text default null, p_phrase text default null, p_guest_letters text default '', p_guest_misses integer default 0)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  max_m constant integer := 5;
  v_day date := (now() at time zone 'Europe/Warsaw')::date;
  v_uid uuid := auth.uid();
  v_member boolean;
  p record; e record; s record;
  v_guessed text; v_misses integer; v_solved boolean := false; v_finished boolean := false;
  v_was_finished boolean := false; v_ch text; v_streak integer := 0; v_best integer := 0; v_reward integer := 0; v_bonus integer := 0; v_new integer;
begin
  select * into p from public.zagraj_daily_puzzle_for(v_day);
  if p.answer is null then return jsonb_build_object('available', false); end if;
  v_member := v_uid is not null and exists(select 1 from auth.users u where u.id = v_uid and not coalesce(u.is_anonymous, false));

  if v_member then
    insert into public.zagraj_daily_plays(user_id, day) values (v_uid, v_day) on conflict do nothing;
    select pl.guessed, pl.phrase_misses, pl.solved, pl.finished_at is not null into v_guessed, v_misses, v_solved, v_was_finished
      from public.zagraj_daily_plays pl where pl.user_id = v_uid and pl.day = v_day for update;
  else
    v_guessed := left(regexp_replace(upper(coalesce(p_guest_letters, '')), '[^A-ZĄĆĘŁŃÓŚŹŻ]', '', 'g'), 40);
    v_misses := least(greatest(coalesce(p_guest_misses, 0), 0), max_m);
  end if;

  select * into e from public.zagraj_daily_eval(p.answer, v_guessed);
  v_solved := v_solved or e.complete;
  v_finished := v_was_finished or v_solved or e.wrong + v_misses >= max_m;

  if not v_finished and (p_letter is not null or p_phrase is not null) then
    if p_letter is not null then
      v_ch := upper(left(trim(p_letter), 1));
      if v_ch ~ '^[A-ZĄĆĘŁŃÓŚŹŻ]$' and position(v_ch in v_guessed) = 0 then v_guessed := v_guessed || v_ch; end if;
    elsif char_length(trim(p_phrase)) > 0 then
      if regexp_replace(upper(left(p_phrase, 80)), '[^A-ZĄĆĘŁŃÓŚŹŻ0-9]', '', 'g') = regexp_replace(p.answer, '[^A-ZĄĆĘŁŃÓŚŹŻ0-9]', '', 'g') then
        v_solved := true;
      else
        v_misses := v_misses + 1;
      end if;
    end if;
    select * into e from public.zagraj_daily_eval(p.answer, v_guessed);
    v_solved := v_solved or e.complete;
    v_finished := v_solved or e.wrong + v_misses >= max_m;

    if v_member then
      update public.zagraj_daily_plays set guessed = v_guessed, phrase_misses = v_misses, mistakes = e.wrong + v_misses,
        solved = v_solved, finished_at = case when v_finished then now() end
        where user_id = v_uid and day = v_day;
      if v_finished then
        insert into public.zagraj_daily_streaks(user_id) values (v_uid) on conflict do nothing;
        select * into s from public.zagraj_daily_streaks where user_id = v_uid for update;
        v_new := case when s.last_day = v_day then s.current when s.last_day = v_day - 1 then s.current + 1 else 1 end;
        update public.zagraj_daily_streaks set current = v_new, best = greatest(best, v_new), last_day = v_day where user_id = v_uid;
        v_reward := case when v_solved then 15 else 5 end;
        insert into public.zagraj_token_ledger(user_id, kind, source_key, amount, label)
          values (v_uid, 'bonus', 'daily:' || v_day, v_reward, 'Zagadka dnia #' || p.number) on conflict do nothing;
        if v_new % 7 = 0 then
          v_bonus := 50;
          insert into public.zagraj_token_ledger(user_id, kind, source_key, amount, label)
            values (v_uid, 'bonus', 'streak:' || v_day, v_bonus, 'Seria ' || v_new || ' dni') on conflict do nothing;
        end if;
      end if;
    end if;
  end if;

  if v_member then
    select case when st.last_day >= v_day - 1 then st.current else 0 end, st.best into v_streak, v_best
      from public.zagraj_daily_streaks st where st.user_id = v_uid;
  end if;

  return jsonb_build_object(
    'available', true, 'number', p.number, 'day', v_day, 'category', p.category,
    'mask', case when v_solved then p.answer else e.mask end,
    'guessed', v_guessed, 'misses', v_misses, 'mistakes', e.wrong + v_misses, 'maxMistakes', max_m,
    'solved', v_solved, 'finished', v_finished, 'answer', case when v_finished then p.answer end,
    'member', v_member,
    'streak', coalesce(v_streak, 0), 'best', coalesce(v_best, 0), 'reward', v_reward, 'bonus', v_bonus);
end $$;
grant execute on function public.zagraj_daily(text, text, text, integer) to anon, authenticated;

-- Dzisiejsze wyniki: ja i moi znajomi.
create or replace function public.zagraj_daily_friends()
returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id),
  ppl as (
    select (select id from me) as uid
    union
    select case when f.user_a = (select id from me) then f.user_b else f.user_a end
      from public.zagraj_friendships f
      where f.status = 'accepted' and (select id from me) in (f.user_a, f.user_b)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'name', coalesce(pr.display_name, 'Gracz'), 'me', pl.user_id = (select id from me),
      'solved', pl.solved, 'mistakes', pl.mistakes,
      'streak', coalesce(st.current, 0)) order by pl.solved desc, pl.mistakes, pl.finished_at), '[]'::jsonb)
  from public.zagraj_daily_plays pl
  join ppl on ppl.uid = pl.user_id
  left join public.player_profiles pr on pr.user_id = pl.user_id
  left join public.zagraj_daily_streaks st on st.user_id = pl.user_id
  where pl.day = (now() at time zone 'Europe/Warsaw')::date and pl.finished_at is not null and (select id from me) is not null;
$$;
revoke all on function public.zagraj_daily_friends() from public, anon;
grant execute on function public.zagraj_daily_friends() to authenticated;

insert into public.zagraj_daily_puzzles(day, category, answer) values
  ('2026-12-26', 'Po świętach', 'ODGRZEWANE PIEROGI'),
  ('2026-12-27', 'Przysłowie', 'NIE CHWAL DNIA PRZED ZACHODEM SŁOŃCA'),
  ('2026-12-28', 'Sylwester', 'ODLICZANIE DO PÓŁNOCY'),
  ('2026-12-29', 'Rzecz w domu', 'PILOT OD TELEWIZORA'),
  ('2026-12-30', 'Zima', 'BAŁWAN Z MARCHEWKĄ'),
  ('2026-12-31', 'Sylwester', 'SZAMPAN I FAJERWERKI'),
  ('2027-01-01', 'Nowy rok', 'POSTANOWIENIA NOWOROCZNE'),
  ('2027-01-02', 'Jedzenie', 'BIGOS Z KAPUSTY'),
  ('2027-01-03', 'Wieczór ze znajomymi', 'KALAMBURY Z PRZYJACIÓŁMI'),
  ('2027-01-04', 'Powiedzenie', 'GDZIE KUCHAREK SZEŚĆ TAM NIE MA CO JEŚĆ'),
  ('2027-01-05', 'Miejsce w Polsce', 'MORSKIE OKO'),
  ('2027-01-06', 'Zawód', 'KIEROWCA AUTOBUSU'),
  ('2027-01-07', 'Zwierzę', 'RUDA WIEWIÓRKA'),
  ('2027-01-08', 'Sport', 'SKOKI NARCIARSKIE'),
  ('2027-01-09', 'Przysłowie', 'KTO RANO WSTAJE TEMU PAN BÓG DAJE'),
  ('2027-01-10', 'Impreza', 'KARAOKE DO RANA'),
  ('2027-01-11', 'Rzecz', 'ŁADOWARKA DO TELEFONU'),
  ('2027-01-12', 'Jedzenie', 'PĄCZEK Z RÓŻĄ'),
  ('2027-01-13', 'Zima', 'ŚLIZGAWKA NA STAWIE'),
  ('2027-01-14', 'Powiedzenie', 'RZUCAĆ GROCHEM O ŚCIANĘ'),
  ('2027-01-15', 'Miejsce w Polsce', 'ZAMEK W MALBORKU'),
  ('2027-01-16', 'Bajka', 'KOT W BUTACH'),
  ('2027-01-17', 'Przysłowie', 'LEPSZY WRÓBEL W GARŚCI NIŻ GOŁĄB NA DACHU'),
  ('2027-01-18', 'Impreza', 'GŁOŚNIK NA CAŁY REGULATOR'),
  ('2027-01-19', 'Jedzenie', 'ROSÓŁ Z MAKARONEM'),
  ('2027-01-20', 'Rzecz', 'PARASOL W KRATKĘ'),
  ('2027-01-21', 'Zawód', 'PROWADZĄCY TELETURNIEJ'),
  ('2027-01-22', 'Zima', 'KULIG Z POCHODNIAMI'),
  ('2027-01-23', 'Sport', 'MECZ PIŁKI NOŻNEJ'),
  ('2027-01-24', 'Powiedzenie', 'MIEĆ MUCHY W NOSIE'),
  ('2027-01-25', 'Zwierzę', 'BIAŁY NIEDŹWIEDŹ'),
  ('2027-01-26', 'Miejsce w Polsce', 'PAŁAC KULTURY I NAUKI'),
  ('2027-01-27', 'Przysłowie', 'NIE MA DYMU BEZ OGNIA'),
  ('2027-01-28', 'Rzecz', 'CIEPŁY KOC Z FRĘDZLAMI'),
  ('2027-01-29', 'Jedzenie', 'PIZZA Z ANANASEM'),
  ('2027-01-30', 'Przysłowie', 'APETYT ROŚNIE W MIARĘ JEDZENIA'),
  ('2027-01-31', 'Powiedzenie', 'ZROBIĆ Z IGŁY WIDŁY'),
  ('2027-02-01', 'Gra', 'RZUT KOSTKĄ'),
  ('2027-02-02', 'Rzecz', 'STARY TELEFON Z KLAPKĄ'),
  ('2027-02-03', 'Zawód', 'STRAŻAK Z DRABINĄ'),
  ('2027-02-04', 'Tłusty czwartek', 'FAWORKI Z CUKREM PUDREM'),
  ('2027-02-05', 'Zima', 'SOPLE LODU NA DACHU'),
  ('2027-02-06', 'Rzecz', 'BUDZIK O SZÓSTEJ RANO'),
  ('2027-02-07', 'Miejsce w Polsce', 'SUKIENNICE W KRAKOWIE'),
  ('2027-02-08', 'Jedzenie', 'GORĄCA CZEKOLADA'),
  ('2027-02-09', 'Powiedzenie', 'OWIJAĆ W BAWEŁNĘ'),
  ('2027-02-10', 'Zwierzę', 'PINGWIN CESARSKI'),
  ('2027-02-11', 'Sport', 'JAZDA NA ŁYŻWACH'),
  ('2027-02-12', 'Przysłowie', 'CO MA WISIEĆ NIE UTONIE'),
  ('2027-02-13', 'Impreza', 'PIERWSZY TANIEC'),
  ('2027-02-14', 'Walentynki', 'RANDKA W CIEMNO'),
  ('2027-02-15', 'Powiedzenie', 'WIDZIAŁY GAŁY CO BRAŁY'),
  ('2027-02-16', 'Miejsce w Polsce', 'MOLO W SOPOCIE'),
  ('2027-02-17', 'Jedzenie', 'ŻUREK W CHLEBIE'),
  ('2027-02-18', 'Zawód', 'DETEKTYW Z LUPĄ'),
  ('2027-02-19', 'Przysłowie', 'GDY KOTA NIE MA MYSZY HARCUJĄ'),
  ('2027-02-20', 'Zima', 'FERIE W GÓRACH'),
  ('2027-02-21', 'Rzecz', 'PUZZLE NA TYSIĄC ELEMENTÓW'),
  ('2027-02-22', 'Powiedzenie', 'SŁOŃ W SKŁADZIE PORCELANY'),
  ('2027-02-23', 'Zwierzę', 'LENIWY KOT NA KANAPIE'),
  ('2027-02-24', 'Jedzenie', 'NALEŚNIKI Z DŻEMEM'),
  ('2027-02-25', 'Sport', 'RZUTY KARNE'),
  ('2027-02-26', 'Przysłowie', 'KAŻDY KIJ MA DWA KOŃCE'),
  ('2027-02-27', 'Miejsce w Polsce', 'KOPALNIA SOLI W WIELICZCE'),
  ('2027-02-28', 'Rzecz', 'KLUCZE POD WYCIERACZKĄ'),
  ('2027-03-01', 'Powiedzenie', 'NA ZŁODZIEJU CZAPKA GORE'),
  ('2027-03-02', 'Wiosna', 'PIERWSZY DZIEŃ WIOSNY'),
  ('2027-03-03', 'Jedzenie', 'LODY W WAFELKU'),
  ('2027-03-04', 'Zawód', 'PILOT SAMOLOTU'),
  ('2027-03-05', 'Przysłowie', 'W MARCU JAK W GARNCU')
on conflict (day) do nothing;
