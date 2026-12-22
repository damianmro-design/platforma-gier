-- „Co Wy na to?” etap 1: bank pytań w paczkach i losowanie dla każdego pokoju.
-- Zgodne wstecz: pokój bez wylosowanych pytań gra na starych tabelach pytań.
-- Kolejność: ten plik, potem supabase/clp-bank-pytan-dane.sql.
-- Uruchamiać na bazie pokoi dopiero po zgodzie właściciela.
begin;

create extension if not exists fuzzystrmatch with schema extensions;

create table if not exists app_private.clp_bank_questions(
  question_key text primary key,
  pack text not null check (pack in ('sylwester','swieta','praca','para','polska','jedzenie','wakacje')),
  prompt text not null,
  answers jsonb not null check (jsonb_array_length(answers) between 5 and 8)
);
alter table app_private.clp_bank_questions enable row level security;
revoke all on app_private.clp_bank_questions from public, anon, authenticated;

-- Migawka pytań pokoju: późniejsza zmiana banku nie psuje trwającej gry.
create table if not exists app_private.clp_room_questions(
  room_id uuid not null references app_private.platform_rooms(id) on delete cascade,
  round text not null check (round in ('r1','r3','r4','r7','final')),
  position integer not null,
  question_key text not null,
  pack text not null,
  prompt text not null,
  answers jsonb not null,
  duel jsonb,
  primary key(room_id,round,position),
  unique(room_id,question_key)
);
alter table app_private.clp_room_questions enable row level security;
revoke all on app_private.clp_room_questions from public, anon, authenticated;

-- Klucze pytań pochodzą teraz także z banku, więc nie mogą wskazywać tylko starych tabel.
alter table app_private.clp_round1_reveals drop constraint if exists clp_round1_reveals_question_key_fkey;
alter table app_private.clp_round3_rankings drop constraint if exists clp_round3_rankings_question_key_fkey;
alter table app_private.clp_round4_predictions drop constraint if exists clp_round4_predictions_question_key_fkey;
alter table app_private.clp_round7_predictions drop constraint if exists clp_round7_predictions_question_key_fkey;
alter table app_private.clp_final_predictions drop constraint if exists clp_final_predictions_question_key_fkey;

create or replace function app_private.clp_top5(p_answers jsonb)
returns jsonb language sql immutable set search_path to '' as $$
  select jsonb_agg(a.elem order by a.ord)
  from jsonb_array_elements(p_answers) with ordinality a(elem,ord) where a.ord<=5;
$$;

create or replace function app_private.clp_labels(p_answers jsonb)
returns jsonb language sql immutable set search_path to '' as $$
  select jsonb_agg(a.elem->>'label' order by a.ord)
  from jsonb_array_elements(p_answers) with ordinality a(elem,ord);
$$;

create or replace function app_private.clp_round1_questions_for(p_room_id uuid)
returns setof app_private.clp_round1_questions language sql stable set search_path to '' as $$
  select x.question_key,x.position,x.prompt,x.answers
  from app_private.clp_room_questions x where x.room_id=p_room_id and x.round='r1'
  union all
  select o.question_key,o.position,o.prompt,o.answers
  from app_private.clp_round1_questions o
  where not exists (select 1 from app_private.clp_room_questions x where x.room_id=p_room_id);
$$;

create or replace function app_private.clp_round3_questions_for(p_room_id uuid)
returns setof app_private.clp_round3_questions language sql stable set search_path to '' as $$
  select x.question_key,x.position,x.prompt,(select jsonb_agg(l.value order by md5(p_room_id::text||l.value)) from jsonb_array_elements_text(app_private.clp_labels(app_private.clp_top5(x.answers))) l(value)),app_private.clp_labels(app_private.clp_top5(x.answers))
  from app_private.clp_room_questions x where x.room_id=p_room_id and x.round='r3'
  union all
  select o.question_key,o.position,o.prompt,o.options,o.correct_order
  from app_private.clp_round3_questions o
  where not exists (select 1 from app_private.clp_room_questions x where x.room_id=p_room_id);
$$;

create or replace function app_private.clp_round4_questions_for(p_room_id uuid)
returns setof app_private.clp_round4_questions language sql stable set search_path to '' as $$
  select x.question_key,x.position,x.prompt,x.answers
  from app_private.clp_room_questions x where x.room_id=p_room_id and x.round='r4'
  union all
  select o.question_key,o.position,o.prompt,o.answers
  from app_private.clp_round4_questions o
  where not exists (select 1 from app_private.clp_room_questions x where x.room_id=p_room_id);
$$;

create or replace function app_private.clp_round7_questions_for(p_room_id uuid)
returns setof app_private.clp_round7_questions language sql stable set search_path to '' as $$
  select x.question_key,x.position,x.prompt,x.duel->>'a',x.duel->>'b',(x.duel->>'pa')::integer,(x.duel->>'pb')::integer
  from app_private.clp_room_questions x where x.room_id=p_room_id and x.round='r7'
  union all
  select o.question_key,o.position,o.prompt,o.option_a,o.option_b,o.percent_a,o.percent_b
  from app_private.clp_round7_questions o
  where not exists (select 1 from app_private.clp_room_questions x where x.room_id=p_room_id);
$$;

create or replace function app_private.clp_final_questions_for(p_room_id uuid)
returns setof app_private.clp_final_questions language sql stable set search_path to '' as $$
  select x.question_key,x.position,x.prompt,app_private.clp_top5(x.answers),case when x.position=5 then 3 else 1 end
  from app_private.clp_room_questions x where x.room_id=p_room_id and x.round='final'
  union all
  select o.question_key,o.position,o.prompt,o.answers,o.multiplier
  from app_private.clp_final_questions o
  where not exists (select 1 from app_private.clp_room_questions x where x.room_id=p_room_id);
$$;

-- Losuje 19 różnych pytań: 3 + 3 + 3 + 5 pojedynków + 5 finałowych.
create or replace function app_private.configure_clp_room_internal(p_code text,p_host_token uuid,p_pack text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare
  target_id uuid;
begin
  if p_pack is null or p_pack not in ('miks','sylwester','swieta','praca','para','polska','jedzenie','wakacje') then
    return false;
  end if;

  select id into target_id from app_private.platform_rooms
  where code=upper(trim(p_code)) and host_token=p_host_token
    and game_slug='co-ludzie-powiedza' and status='lobby' and expires_at>now()
  for update;
  if target_id is null then return false; end if;

  delete from app_private.clp_room_questions where room_id=target_id;

  with ranked as (
    -- W miksie najpierw po jednym pytaniu z każdej paczki, potem po drugim itd.
    select b.*, row_number() over(partition by b.pack order by random()) as pack_turn
    from app_private.clp_bank_questions b
    where p_pack='miks' or b.pack=p_pack
  ), picked as (
    select * from ranked order by pack_turn, random() limit 19
  ), numbered as (
    select p.*, row_number() over(order by random())::integer as n from picked p
  ), placed as (
    select n.*,
      case when n<=3 then 'r1' when n<=6 then 'r3' when n<=9 then 'r4' when n<=14 then 'r7' else 'final' end as round,
      case when n<=3 then n when n<=6 then n-3 when n<=9 then n-6 when n<=14 then n-9 else n-14 end as pos
    from numbered n
  )
  insert into app_private.clp_room_questions(room_id,round,position,question_key,pack,prompt,answers,duel)
  select target_id,p.round,p.pos,p.question_key,p.pack,p.prompt,p.answers,
    case when p.round='r7' then (
      -- Czołówka kontra dalsze miejsce; kolejność na ekranie jest losowa.
      select case when random()<0.5
        then jsonb_build_object('a',hi.label,'b',lo.label,'pa',s.share,'pb',100-s.share)
        else jsonb_build_object('a',lo.label,'b',hi.label,'pa',100-s.share,'pb',s.share) end
      from (select a.elem->>'label' as label,(a.elem->>'percent')::integer as pct
            from jsonb_array_elements(p.answers) with ordinality a(elem,ord)
            where a.ord<=2 order by random() limit 1) hi,
           (select a.elem->>'label' as label,(a.elem->>'percent')::integer as pct
            from jsonb_array_elements(p.answers) with ordinality a(elem,ord)
            where a.ord>=3 order by random() limit 1) lo,
           lateral (select greatest(51,round(100.0*hi.pct/(hi.pct+lo.pct))::integer) as share) s
    ) end
  from placed p;

  if (select count(*) from app_private.clp_room_questions where room_id=target_id)<>19 then
    raise exception 'Question bank too small';
  end if;
  return true;
end;
$$;

create or replace function public.configure_clp_room(p_code text,p_host_token uuid,p_pack text)
returns boolean language sql security definer set search_path to '' as $$
  select app_private.configure_clp_room_internal(p_code,p_host_token,p_pack);
$$;

-- Rozpoznaje wpisaną odpowiedź: dokładnie, po rdzeniu słowa albo z drobną literówką.
-- Remis między dwiema odpowiedziami oznacza brak trafienia.
create or replace function app_private.clp_match_answer(p_answers jsonb,p_guess text)
returns text language sql stable set search_path to '' as $$
  with g as (select trim(app_private.clp_normalize_text(p_guess)) as txt),
  words as (select w.value as w from g, lateral regexp_split_to_table(g.txt,' ') w(value) where w.value<>''),
  phrases as (
    select a.elem->>'key' as k, trim(app_private.clp_normalize_text(p.value)) as txt
    from jsonb_array_elements(p_answers) a(elem),
      lateral (select a.elem->>'label' as value
               union all select jsonb_array_elements_text(coalesce(a.elem->'aliases','[]'::jsonb))) p
  ),
  stems as (
    select a.elem->>'key' as k, s.value as raw, t.value as stem
    from jsonb_array_elements(p_answers) a(elem),
      lateral jsonb_array_elements_text(coalesce(a.elem->'stems','[]'::jsonb)) s(value),
      lateral regexp_split_to_table(trim(app_private.clp_normalize_text(s.value)),' ') t(value)
  ),
  stem_hits as (
    select k, raw, length(string_agg(stem,'')) as len,
      bool_and(exists(select 1 from words where case when length(stem)<=2 then w=stem
        else left(w,length(stem))=stem and (length(stem)>3 or length(w)<=7) end)) as exact_hit,
      bool_and(exists(select 1 from words where length(stem)>=4 and length(w)>=4 and left(w,1)=left(stem,1)
        and extensions.levenshtein(left(w,length(stem)),stem)<=1)) as fuzzy_hit
    from stems group by k, raw
  ),
  hits as (
    select k,1 as tier,length(p.txt) as len from phrases p,g where p.txt=g.txt and g.txt<>''
    union all select k,2,len from stem_hits where exact_hit
    union all
    select k,3,length(p.txt) from phrases p,g
    where length(g.txt) between 5 and 50 and length(p.txt)<=60
      and extensions.levenshtein(g.txt,p.txt)<=case when length(p.txt)>=9 then 2 else 1 end
    union all select k,4,len from stem_hits where fuzzy_hit
  ),
  best as (select k,min(tier) as tier from hits group by k),
  scored as (
    select b.k,b.tier,max(h.len) as len from best b join hits h on h.k=b.k and h.tier=b.tier group by b.k,b.tier
  ),
  ranked as (select k,rank() over(order by tier,len desc) as r from scored)
  select case when count(*)=1 then max(k) end from ranked where r=1;
$$;

revoke all on function app_private.clp_top5(jsonb) from public, anon, authenticated;
revoke all on function app_private.clp_labels(jsonb) from public, anon, authenticated;
revoke all on function app_private.clp_match_answer(jsonb,text) from public, anon, authenticated;
revoke all on function app_private.clp_round1_questions_for(uuid) from public, anon, authenticated;
revoke all on function app_private.clp_round3_questions_for(uuid) from public, anon, authenticated;
revoke all on function app_private.clp_round4_questions_for(uuid) from public, anon, authenticated;
revoke all on function app_private.clp_round7_questions_for(uuid) from public, anon, authenticated;
revoke all on function app_private.clp_final_questions_for(uuid) from public, anon, authenticated;
revoke all on function app_private.configure_clp_room_internal(text,uuid,text) from public, anon, authenticated;
revoke all on function public.configure_clp_room(text,uuid,text) from public;
grant execute on function public.configure_clp_room(text,uuid,text) to anon, authenticated, service_role;

-- Istniejące funkcje gry: zmienia się tylko źródło pytań (i rozpoznawanie odpowiedzi w rundzie 1).
CREATE OR REPLACE FUNCTION app_private.get_clp_final_state_internal(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_final_questions%rowtype;
  predictor_a jsonb;
  predictor_b jsonb;
  predictor_a_id uuid;
  predictor_b_id uuid;
  prediction_a jsonb;
  prediction_b jsonb;
  tiebreak_a jsonb;
  tiebreak_b jsonb;
  board jsonb;
  options jsonb;
  total_questions integer;
  predictor_offset integer;
begin
  select * into r
  from app_private.platform_rooms
  where code=upper(trim(p_code))
    and game_slug='co-ludzie-powiedza'
    and status='active'
    and game_phase in ('final','finished')
    and expires_at>now()
  limit 1;
  if r.id is null then return null; end if;

  select * into s from app_private.clp_game_state where room_id=r.id;
  if s.room_id is null then return null; end if;

  select count(*) into total_questions from app_private.clp_final_questions_for(r.id);
  select * into q from app_private.clp_final_questions_for(r.id)
  order by position
  offset least(s.final_question_index,greatest(total_questions-1,0))
  limit 1;

  predictor_offset := s.final_question_index + case when s.final_mode='tiebreak' then 25 else 20 end;
  predictor_a_id := app_private.clp_round2_predictor(r.id,'A',predictor_offset);
  predictor_b_id := app_private.clp_round2_predictor(r.id,'B',predictor_offset);

  select jsonb_build_object('id',p.id,'display_name',p.display_name,'avatar',p.avatar,'team',p.team)
  into predictor_a from app_private.room_players p where p.id=predictor_a_id;
  select jsonb_build_object('id',p.id,'display_name',p.display_name,'avatar',p.avatar,'team',p.team)
  into predictor_b from app_private.room_players p where p.id=predictor_b_id;

  select jsonb_build_object(
    'answer',case when s.final_mode in ('reveal','finished') then x.answer_value else null end,
    'locked',true,'playerId',x.player_id
  ) into prediction_a
  from app_private.clp_final_predictions x
  where x.room_id=r.id and x.question_key=q.question_key and x.team='A';

  select jsonb_build_object(
    'answer',case when s.final_mode in ('reveal','finished') then x.answer_value else null end,
    'locked',true,'playerId',x.player_id
  ) into prediction_b
  from app_private.clp_final_predictions x
  where x.room_id=r.id and x.question_key=q.question_key and x.team='B';

  select jsonb_build_object(
    'count',case when s.final_mode='finished' then x.predicted_percent else null end,
    'locked',true,'playerId',x.player_id
  ) into tiebreak_a
  from app_private.clp_final_tiebreak x where x.room_id=r.id and x.team='A';

  select jsonb_build_object(
    'count',case when s.final_mode='finished' then x.predicted_percent else null end,
    'locked',true,'playerId',x.player_id
  ) into tiebreak_b
  from app_private.clp_final_tiebreak x where x.room_id=r.id and x.team='B';

  if s.final_mode in ('reveal','finished') then
    select
      jsonb_agg(
        jsonb_build_object(
          'label',a.elem->>'label',
          'percent',(a.elem->>'percent')::integer,
          'rank',a.ord
        ) order by a.ord
      ),
      jsonb_agg(a.elem->>'label' order by md5(r.id::text || ':' || q.question_key || ':' || (a.elem->>'label')))
    into board, options
    from jsonb_array_elements(q.answers) with ordinality a(elem,ord);
  else
    with shuffled as (
      select a.elem,
             row_number() over (
               order by md5(r.id::text || ':' || q.question_key || ':' || (a.elem->>'label'))
             ) as display_position
      from jsonb_array_elements(q.answers) a(elem)
    )
    select
      jsonb_agg(
        jsonb_build_object(
          'label',elem->>'label',
          'percent',null,
          'rank',null
        ) order by display_position
      ),
      jsonb_agg(elem->>'label' order by display_position)
    into board, options
    from shuffled;
  end if;

  return jsonb_build_object(
    'questionIndex',s.final_question_index,
    'questionCount',total_questions,
    'questionKey',q.question_key,
    'prompt',q.prompt,
    'options',coalesce(options,'[]'::jsonb),
    'board',coalesce(board,'[]'::jsonb),
    'multiplier',q.multiplier,
    'mode',s.final_mode,
    'scoreA',s.score_a,'scoreB',s.score_b,
    'startScoreA',coalesce(s.final_start_score_a,s.score_a),
    'startScoreB',coalesce(s.final_start_score_b,s.score_b),
    'winner',s.final_winner,
    'predictorA',predictor_a,'predictorB',predictor_b,
    'predictionA',prediction_a,'predictionB',prediction_b,
    'tiebreakA',tiebreak_a,'tiebreakB',tiebreak_b,
    'tiebreakPrompt','Jak myślicie: ile procent osób sięga po telefon w 5 minut po przebudzeniu?',
    'tiebreakCorrectPercent',case when s.final_mode='finished' then 74 else null end,
    'lastEvent',s.final_last_event
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.get_clp_round1_state_internal(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_round1_questions%rowtype;
  answerer_id uuid;
  answerer jsonb;
  board jsonb;
  players jsonb;
  question_count integer;
  is_between boolean;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and expires_at > now()
  limit 1;

  if r.id is null or r.game_phase <> 'round_1' then
    return null;
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id;

  if s.room_id is null then
    return null;
  end if;

  select count(*) into question_count
  from app_private.clp_round1_questions_for(r.id);

  select * into q
  from app_private.clp_round1_questions_for(r.id)
  order by position
  offset s.round1_question_index
  limit 1;

  is_between := s.round1_mode = 'between';

  answerer_id := app_private.clp_round1_current_answerer(
    r.id,
    s.round1_active_team,
    case when s.round1_active_team = 'A'
      then s.round1_turn_seq_a
      else s.round1_turn_seq_b
    end
  );

  select jsonb_build_object(
    'id', p.id,
    'display_name', p.display_name,
    'avatar', p.avatar,
    'team', p.team
  )
  into answerer
  from app_private.room_players p
  where p.id = answerer_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'key', a.elem->>'key',
        'label', case
          when is_between or rev.answer_key is not null then a.elem->>'label'
          else null
        end,
        'points', case
          when is_between or rev.answer_key is not null then (a.elem->>'points')::integer
          else null
        end,
        'revealed', (rev.answer_key is not null),
        'position', a.ord
      )
      order by a.ord
    ),
    '[]'::jsonb
  )
  into board
  from jsonb_array_elements(q.answers) with ordinality a(elem, ord)
  left join app_private.clp_round1_reveals rev
    on rev.room_id = r.id
   and rev.question_key = q.question_key
   and rev.answer_key = a.elem->>'key';

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'display_name', p.display_name,
        'avatar', p.avatar,
        'team', p.team
      )
      order by p.joined_at, p.id
    ),
    '[]'::jsonb
  )
  into players
  from app_private.room_players p
  where p.room_id = r.id;

  return jsonb_build_object(
    'questionIndex', s.round1_question_index,
    'questionCount', question_count,
    'questionKey', q.question_key,
    'prompt', q.prompt,
    'board', board,
    'activeTeam', s.round1_active_team,
    'mode', s.round1_mode,
    'strikes', s.round1_strikes,
    'scoreA', s.score_a,
    'scoreB', s.score_b,
    'questionBank', s.round1_question_bank,
    'answerer', answerer,
    'players', players,
    'lastEvent', s.round1_last_event
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.get_clp_round3_state_internal(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_round3_questions%rowtype;
  predictor_a jsonb;
  predictor_b jsonb;
  rank_a jsonb;
  rank_b jsonb;
  predictor_a_id uuid;
  predictor_b_id uuid;
  total_questions integer;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_3'
    and expires_at > now()
  limit 1;

  if r.id is null then
    return null;
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id;

  if s.room_id is null then
    return null;
  end if;

  select count(*) into total_questions
  from app_private.clp_round3_questions_for(r.id);

  select * into q
  from app_private.clp_round3_questions_for(r.id)
  order by position
  offset s.round3_question_index
  limit 1;

  predictor_a_id := app_private.clp_round2_predictor(
    r.id, 'A', s.round3_question_index + 3
  );
  predictor_b_id := app_private.clp_round2_predictor(
    r.id, 'B', s.round3_question_index + 3
  );

  select jsonb_build_object(
    'id', p.id,
    'display_name', p.display_name,
    'avatar', p.avatar,
    'team', p.team
  )
  into predictor_a
  from app_private.room_players p
  where p.id = predictor_a_id;

  select jsonb_build_object(
    'id', p.id,
    'display_name', p.display_name,
    'avatar', p.avatar,
    'team', p.team
  )
  into predictor_b
  from app_private.room_players p
  where p.id = predictor_b_id;

  select jsonb_build_object(
    'ranking', case when s.round3_mode = 'reveal' then x.ranking else null end,
    'locked', true,
    'playerId', x.player_id
  )
  into rank_a
  from app_private.clp_round3_rankings x
  where x.room_id = r.id
    and x.question_key = q.question_key
    and x.team = 'A';

  select jsonb_build_object(
    'ranking', case when s.round3_mode = 'reveal' then x.ranking else null end,
    'locked', true,
    'playerId', x.player_id
  )
  into rank_b
  from app_private.clp_round3_rankings x
  where x.room_id = r.id
    and x.question_key = q.question_key
    and x.team = 'B';

  return jsonb_build_object(
    'questionIndex', s.round3_question_index,
    'questionCount', total_questions,
    'questionKey', q.question_key,
    'prompt', q.prompt,
    'options', q.options,
    'correctOrder', case
      when s.round3_mode = 'reveal' then q.correct_order
      else null
    end,
    'mode', s.round3_mode,
    'scoreA', s.score_a,
    'scoreB', s.score_b,
    'predictorA', predictor_a,
    'predictorB', predictor_b,
    'rankingA', rank_a,
    'rankingB', rank_b,
    'lastEvent', s.round3_last_event
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.get_clp_round4_state_internal(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_round4_questions%rowtype;
  predictor_a jsonb;
  predictor_b jsonb;
  predictor_a_id uuid;
  predictor_b_id uuid;
  prediction_a jsonb;
  prediction_b jsonb;
  board jsonb;
  options jsonb;
  total_questions integer;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_4'
    and expires_at > now()
  limit 1;
  if r.id is null then return null; end if;

  select * into s from app_private.clp_game_state where room_id = r.id;
  if s.room_id is null then return null; end if;

  select count(*) into total_questions from app_private.clp_round4_questions_for(r.id);
  select * into q from app_private.clp_round4_questions_for(r.id)
  order by position offset s.round4_question_index limit 1;

  predictor_a_id := app_private.clp_round2_predictor(r.id,'A',s.round4_question_index+6);
  predictor_b_id := app_private.clp_round2_predictor(r.id,'B',s.round4_question_index+6);

  select jsonb_build_object('id',p.id,'display_name',p.display_name,'avatar',p.avatar,'team',p.team)
  into predictor_a from app_private.room_players p where p.id=predictor_a_id;
  select jsonb_build_object('id',p.id,'display_name',p.display_name,'avatar',p.avatar,'team',p.team)
  into predictor_b from app_private.room_players p where p.id=predictor_b_id;

  select jsonb_build_object(
    'answer',case when s.round4_mode='reveal' then x.answer_value else null end,
    'locked',true,'playerId',x.player_id
  ) into prediction_a
  from app_private.clp_round4_predictions x
  where x.room_id=r.id and x.question_key=q.question_key and x.team='A';

  select jsonb_build_object(
    'answer',case when s.round4_mode='reveal' then x.answer_value else null end,
    'locked',true,'playerId',x.player_id
  ) into prediction_b
  from app_private.clp_round4_predictions x
  where x.room_id=r.id and x.question_key=q.question_key and x.team='B';

  with shuffled as (
    select
      a.elem,
      row_number() over (
        order by md5(r.id::text || ':' || q.question_key || ':' || (a.elem->>'label'))
      ) as display_position
    from jsonb_array_elements(q.answers) a(elem)
  )
  select
    jsonb_agg(
      jsonb_build_object(
        'label',elem->>'label',
        'percent',case when s.round4_mode='reveal' then (elem->>'percent')::integer else null end,
        'position',display_position
      ) order by display_position
    ),
    jsonb_agg(elem->>'label' order by display_position)
  into board, options
  from shuffled;

  return jsonb_build_object(
    'questionIndex',s.round4_question_index,
    'questionCount',total_questions,
    'questionKey',q.question_key,
    'prompt',q.prompt,
    'options',coalesce(options,'[]'::jsonb),
    'board',coalesce(board,'[]'::jsonb),
    'mode',s.round4_mode,
    'scoreA',s.score_a,'scoreB',s.score_b,
    'predictorA',predictor_a,'predictorB',predictor_b,
    'predictionA',prediction_a,'predictionB',prediction_b,
    'lastEvent',s.round4_last_event
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.get_clp_round7_state_internal(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_round7_questions%rowtype;
  predictor_a jsonb;
  predictor_b jsonb;
  predictor_a_id uuid;
  predictor_b_id uuid;
  prediction_a jsonb;
  prediction_b jsonb;
  total_questions integer;
  correct_answer text;
  swap_sides boolean;
  display_option_a text;
  display_option_b text;
  display_percent_a integer;
  display_percent_b integer;
begin
  select * into r from app_private.platform_rooms
  where code=upper(trim(p_code))
    and game_slug='co-ludzie-powiedza'
    and status='active'
    and game_phase='round_7'
    and expires_at>now()
  limit 1;
  if r.id is null then return null; end if;

  select * into s from app_private.clp_game_state where room_id=r.id;
  if s.room_id is null then return null; end if;

  select count(*) into total_questions from app_private.clp_round7_questions_for(r.id);
  select * into q from app_private.clp_round7_questions_for(r.id)
  order by position offset s.round7_question_index limit 1;

  swap_sides := (get_byte(decode(md5(r.id::text || ':' || q.question_key),'hex'),0) % 2) = 1;
  display_option_a := case when swap_sides then q.option_b else q.option_a end;
  display_option_b := case when swap_sides then q.option_a else q.option_b end;
  display_percent_a := case when swap_sides then q.percent_b else q.percent_a end;
  display_percent_b := case when swap_sides then q.percent_a else q.percent_b end;

  predictor_a_id := app_private.clp_round2_predictor(r.id,'A',s.round7_question_index+15);
  predictor_b_id := app_private.clp_round2_predictor(r.id,'B',s.round7_question_index+15);

  select jsonb_build_object('id',p.id,'display_name',p.display_name,'avatar',p.avatar,'team',p.team)
  into predictor_a from app_private.room_players p where p.id=predictor_a_id;
  select jsonb_build_object('id',p.id,'display_name',p.display_name,'avatar',p.avatar,'team',p.team)
  into predictor_b from app_private.room_players p where p.id=predictor_b_id;

  select jsonb_build_object(
    'answer',case when s.round7_mode='reveal' then x.answer_value else null end,
    'locked',true,'playerId',x.player_id
  ) into prediction_a
  from app_private.clp_round7_predictions x
  where x.room_id=r.id and x.question_key=q.question_key and x.team='A';

  select jsonb_build_object(
    'answer',case when s.round7_mode='reveal' then x.answer_value else null end,
    'locked',true,'playerId',x.player_id
  ) into prediction_b
  from app_private.clp_round7_predictions x
  where x.room_id=r.id and x.question_key=q.question_key and x.team='B';

  correct_answer := case when q.percent_a >= q.percent_b then q.option_a else q.option_b end;

  return jsonb_build_object(
    'questionIndex',s.round7_question_index,
    'questionCount',total_questions,
    'questionKey',q.question_key,
    'prompt',q.prompt,
    'optionA',display_option_a,'optionB',display_option_b,
    'percentA',case when s.round7_mode='reveal' then display_percent_a else null end,
    'percentB',case when s.round7_mode='reveal' then display_percent_b else null end,
    'correctAnswer',case when s.round7_mode='reveal' then correct_answer else null end,
    'mode',s.round7_mode,
    'scoreA',s.score_a,'scoreB',s.score_b,
    'predictorA',predictor_a,'predictorB',predictor_b,
    'predictionA',prediction_a,'predictionB',prediction_b,
    'lastEvent',s.round7_last_event
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.next_clp_final_question_internal(p_code text, p_host_token uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  total_questions integer;
  next_index integer;
begin
  select * into r from app_private.platform_rooms
  where code=upper(trim(p_code))
    and host_token=p_host_token
    and game_slug='co-ludzie-powiedza'
    and status='active'
    and game_phase='final'
    and expires_at>now()
  limit 1;

  if r.id is null then return null; end if;

  select * into s from app_private.clp_game_state
  where room_id=r.id for update;

  if s.final_mode <> 'reveal' then return 'final'; end if;

  select count(*) into total_questions from app_private.clp_final_questions_for(r.id);
  next_index := s.final_question_index + 1;

  if next_index >= total_questions then
    if s.score_a > s.score_b then
      update app_private.clp_game_state
      set final_mode='finished', final_winner='A',
          final_last_event=jsonb_build_object('type','game_finished','winner','A'),
          updated_at=now()
      where room_id=r.id;
      update app_private.platform_rooms set game_phase='finished' where id=r.id;
      return 'finished';
    elsif s.score_b > s.score_a then
      update app_private.clp_game_state
      set final_mode='finished', final_winner='B',
          final_last_event=jsonb_build_object('type','game_finished','winner','B'),
          updated_at=now()
      where room_id=r.id;
      update app_private.platform_rooms set game_phase='finished' where id=r.id;
      return 'finished';
    else
      update app_private.clp_game_state
      set final_mode='tiebreak',
          final_last_event=jsonb_build_object('type','tiebreak_started'),
          updated_at=now()
      where room_id=r.id;
      return 'final';
    end if;
  end if;

  update app_private.clp_game_state
  set final_question_index=next_index,
      final_mode='predict',
      final_last_event=null,
      updated_at=now()
  where room_id=r.id;

  return 'final';
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.next_clp_round1_question_internal(p_code text, p_host_token uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  total_questions integer;
  next_index integer;
  next_team text;
begin
  select * into r
  from app_private.platform_rooms
  where code=upper(trim(p_code))
    and host_token=p_host_token
    and game_slug='co-ludzie-powiedza'
    and status='active'
    and game_phase='round_1'
    and expires_at>now()
  limit 1;
  if r.id is null then return null; end if;

  select * into s from app_private.clp_game_state where room_id=r.id for update;
  if s.round1_mode<>'between' then return 'round_1'; end if;

  select count(*) into total_questions from app_private.clp_round1_questions_for(r.id);
  next_index:=s.round1_question_index+1;

  if next_index>=total_questions then
    update app_private.platform_rooms set game_phase='round_2' where id=r.id;
    return 'round_2';
  end if;

  next_team:=case when s.round1_active_team='A' then 'B' else 'A' end;

  update app_private.clp_game_state
  set round1_question_index=next_index,
      round1_active_team=next_team,
      round1_mode='play',
      round1_strikes=0,
      round1_question_bank=0,
      round1_last_event=null,
      updated_at=now()
  where room_id=r.id;

  return 'round_1';
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.next_clp_round3_question_internal(p_code text, p_host_token uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  total_questions integer;
  next_index integer;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and host_token = p_host_token
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_3'
    and expires_at > now()
  limit 1;

  if r.id is null then
    return null;
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id
  for update;

  if s.round3_mode <> 'reveal' then
    return 'round_3';
  end if;

  select count(*) into total_questions
  from app_private.clp_round3_questions_for(r.id);

  next_index := s.round3_question_index + 1;

  if next_index >= total_questions then
    update app_private.platform_rooms
    set game_phase = 'round_4'
    where id = r.id;

    return 'round_4';
  end if;

  update app_private.clp_game_state
  set
    round3_question_index = next_index,
    round3_mode = 'rank',
    round3_last_event = null,
    updated_at = now()
  where room_id = r.id;

  return 'round_3';
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.next_clp_round4_question_internal(p_code text, p_host_token uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  total_questions integer;
  next_index integer;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and host_token = p_host_token
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_4'
    and expires_at > now()
  limit 1;

  if r.id is null then
    return null;
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id
  for update;

  if s.round4_mode <> 'reveal' then
    return 'round_4';
  end if;

  select count(*) into total_questions
  from app_private.clp_round4_questions_for(r.id);

  next_index := s.round4_question_index + 1;

  if next_index >= total_questions then
    update app_private.platform_rooms
    set game_phase = 'round_5'
    where id = r.id;

    return 'round_5';
  end if;

  update app_private.clp_game_state
  set
    round4_question_index = next_index,
    round4_mode = 'pick',
    round4_last_event = null,
    updated_at = now()
  where room_id = r.id;

  return 'round_4';
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.next_clp_round7_question_internal(p_code text, p_host_token uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  total_questions integer;
  next_index integer;
  old_score_a integer;
  old_score_b integer;
begin
  select * into r
  from app_private.platform_rooms
  where code=upper(trim(p_code))
    and host_token=p_host_token
    and game_slug='co-ludzie-powiedza'
    and status='active'
    and game_phase='round_7'
    and expires_at>now()
  limit 1;
  if r.id is null then return null; end if;

  select * into s from app_private.clp_game_state where room_id=r.id for update;
  if s.round7_mode <> 'reveal' then return 'round_7'; end if;

  select count(*) into total_questions from app_private.clp_round7_questions_for(r.id);
  next_index := s.round7_question_index + 1;

  if next_index >= total_questions then
    old_score_a := s.score_a;
    old_score_b := s.score_b;

    update app_private.clp_game_state
    set final_start_score_a=old_score_a,
        final_start_score_b=old_score_b,
        score_a=case when old_score_a > old_score_b then 50 else 0 end,
        score_b=case when old_score_b > old_score_a then 50 else 0 end,
        final_question_index=0,
        final_mode='predict',
        final_winner=null,
        final_last_event=jsonb_build_object(
          'type','final_started',
          'previousScoreA',old_score_a,
          'previousScoreB',old_score_b,
          'bonusTeam',case when old_score_a > old_score_b then 'A' when old_score_b > old_score_a then 'B' else null end,
          'bonusPoints',case when old_score_a = old_score_b then 0 else 50 end
        ),
        updated_at=now()
    where room_id=r.id;

    update app_private.platform_rooms set game_phase='final' where id=r.id;
    return 'final';
  end if;

  update app_private.clp_game_state
  set round7_question_index=next_index,
      round7_mode='predict',
      round7_last_event=null,
      updated_at=now()
  where room_id=r.id;

  return 'round_7';
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.submit_clp_final_prediction_internal(p_code text, p_player_token uuid, p_answer_value text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_final_questions%rowtype;
  p app_private.room_players%rowtype;
  expected_player uuid;
  submitted_count integer;
  rank_a integer;
  rank_b integer;
  pick_a text;
  pick_b text;
  gain_a integer := 0;
  gain_b integer := 0;
begin
  select * into r from app_private.platform_rooms
  where code=upper(trim(p_code))
    and game_slug='co-ludzie-powiedza'
    and status='active'
    and game_phase='final'
    and expires_at>now()
  limit 1;

  if r.id is null then raise exception 'Final not active'; end if;

  select * into s from app_private.clp_game_state
  where room_id=r.id for update;

  if s.final_mode <> 'predict' then raise exception 'Predictions closed'; end if;

  select * into p from app_private.room_players
  where room_id=r.id and player_token=p_player_token limit 1;

  if p.id is null or p.team not in ('A','B') then raise exception 'Player not found'; end if;

  expected_player := app_private.clp_round2_predictor(
    r.id, p.team, s.final_question_index + 20
  );
  if expected_player is distinct from p.id then raise exception 'Not your turn'; end if;

  select * into q from app_private.clp_final_questions_for(r.id)
  order by position offset s.final_question_index limit 1;

  if not exists (
    select 1 from jsonb_array_elements(q.answers) a(elem)
    where a.elem->>'label'=trim(p_answer_value)
  ) then raise exception 'Invalid prediction'; end if;

  if exists (
    select 1 from app_private.clp_final_predictions pr
    where pr.room_id=r.id and pr.question_key=q.question_key and pr.team=p.team
  ) then raise exception 'Prediction already locked'; end if;

  insert into app_private.clp_final_predictions(room_id,question_key,team,player_id,answer_value)
  values(r.id,q.question_key,p.team,p.id,trim(p_answer_value));

  select count(*) into submitted_count
  from app_private.clp_final_predictions pr
  where pr.room_id=r.id and pr.question_key=q.question_key;

  if submitted_count < 2 then
    return jsonb_build_object('type','final_locked','team',p.team);
  end if;

  select answer_value into pick_a from app_private.clp_final_predictions
  where room_id=r.id and question_key=q.question_key and team='A';
  select answer_value into pick_b from app_private.clp_final_predictions
  where room_id=r.id and question_key=q.question_key and team='B';

  select a.ord::integer into rank_a
  from jsonb_array_elements(q.answers) with ordinality a(elem,ord)
  where a.elem->>'label'=pick_a;

  select a.ord::integer into rank_b
  from jsonb_array_elements(q.answers) with ordinality a(elem,ord)
  where a.elem->>'label'=pick_b;

  gain_a := (60 - rank_a * 10) * q.multiplier;
  gain_b := (60 - rank_b * 10) * q.multiplier;

  update app_private.clp_game_state
  set score_a=score_a+gain_a,
      score_b=score_b+gain_b,
      final_mode='reveal',
      final_last_event=jsonb_build_object(
        'type','final_reveal',
        'rankA',rank_a,'rankB',rank_b,
        'scoreGainA',gain_a,'scoreGainB',gain_b,
        'multiplier',q.multiplier
      ),
      updated_at=now()
  where room_id=r.id;

  return jsonb_build_object(
    'type','final_reveal',
    'rankA',rank_a,'rankB',rank_b,
    'scoreGainA',gain_a,'scoreGainB',gain_b,
    'multiplier',q.multiplier
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.submit_clp_round1_guess_internal(p_code text, p_player_token uuid, p_guess text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_round1_questions%rowtype;
  player app_private.room_players%rowtype;
  expected_answerer uuid;
  normalized_guess text;
  matched jsonb;
  matched_key text;
  matched_points integer;
  reveal_count integer;
  answer_count integer;
  bonus integer := 0;
  event_type text;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_1'
    and expires_at > now()
  limit 1;

  if r.id is null then
    raise exception 'Round not active';
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id
  for update;

  if s.round1_mode not in ('play','steal') then
    raise exception 'Question is not accepting answers';
  end if;

  select * into player
  from app_private.room_players
  where room_id = r.id
    and player_token = p_player_token
  limit 1;

  if player.id is null or player.team <> s.round1_active_team then
    raise exception 'Not your team turn';
  end if;

  expected_answerer := app_private.clp_round1_current_answerer(
    r.id,
    s.round1_active_team,
    case when s.round1_active_team = 'A'
      then s.round1_turn_seq_a
      else s.round1_turn_seq_b
    end
  );

  if expected_answerer is distinct from player.id then
    raise exception 'Not your turn';
  end if;

  select * into q
  from app_private.clp_round1_questions_for(r.id)
  order by position
  offset s.round1_question_index
  limit 1;

  normalized_guess := app_private.clp_normalize_text(p_guess);

  if char_length(normalized_guess) < 1 or char_length(normalized_guess) > 50 then
    raise exception 'Invalid guess';
  end if;

  select a.elem
  into matched
  from jsonb_array_elements(q.answers) a(elem)
  where a.elem->>'key' = app_private.clp_match_answer(q.answers, p_guess)
    and not exists (
      select 1
      from app_private.clp_round1_reveals rev
      where rev.room_id = r.id
        and rev.question_key = q.question_key
        and rev.answer_key = a.elem->>'key'
    )
  limit 1;

  if s.round1_active_team = 'A' then
    s.round1_turn_seq_a := s.round1_turn_seq_a + 1;
  else
    s.round1_turn_seq_b := s.round1_turn_seq_b + 1;
  end if;

  if matched is not null then
    matched_key := matched->>'key';
    matched_points := (matched->>'points')::integer;

    insert into app_private.clp_round1_reveals (
      room_id, question_key, answer_key, revealed_by_team
    )
    values (
      r.id, q.question_key, matched_key, s.round1_active_team
    )
    on conflict do nothing;

    if s.round1_active_team = 'A' then
      s.score_a := s.score_a + matched_points;
    else
      s.score_b := s.score_b + matched_points;
    end if;

    if s.round1_mode = 'steal' then
      bonus := ceil(s.round1_question_bank * 0.5)::integer;
      if s.round1_active_team = 'A' then
        s.score_a := s.score_a + bonus;
      else
        s.score_b := s.score_b + bonus;
      end if;
      s.round1_mode := 'between';
      event_type := 'steal_success';
    else
      s.round1_question_bank := s.round1_question_bank + matched_points;
      event_type := 'correct';

      select count(*) into reveal_count
      from app_private.clp_round1_reveals
      where room_id = r.id
        and question_key = q.question_key;

      select jsonb_array_length(q.answers) into answer_count;

      if reveal_count >= answer_count then
        s.round1_mode := 'between';
        event_type := 'board_complete';
      end if;
    end if;

    s.round1_last_event := jsonb_build_object(
      'type', event_type,
      'team', s.round1_active_team,
      'playerId', player.id,
      'playerName', player.display_name,
      'guess', trim(p_guess),
      'answerKey', matched_key,
      'answerLabel', matched->>'label',
      'points', matched_points,
      'bonus', bonus
    );
  else
    if s.round1_mode = 'steal' then
      s.round1_mode := 'between';
      event_type := 'steal_failed';
    else
      s.round1_strikes := s.round1_strikes + 1;
      event_type := 'wrong';

      if s.round1_strikes >= 2 then
        s.round1_active_team := case when s.round1_active_team = 'A' then 'B' else 'A' end;
        s.round1_mode := 'steal';
        s.round1_strikes := 0;
        event_type := 'pass_to_steal';
      end if;
    end if;

    s.round1_last_event := jsonb_build_object(
      'type', event_type,
      'team', player.team,
      'playerId', player.id,
      'playerName', player.display_name,
      'guess', trim(p_guess)
    );
  end if;

  update app_private.clp_game_state
  set
    score_a = s.score_a,
    score_b = s.score_b,
    round1_active_team = s.round1_active_team,
    round1_mode = s.round1_mode,
    round1_strikes = s.round1_strikes,
    round1_turn_seq_a = s.round1_turn_seq_a,
    round1_turn_seq_b = s.round1_turn_seq_b,
    round1_question_bank = s.round1_question_bank,
    round1_last_event = s.round1_last_event,
    updated_at = now()
  where room_id = r.id;

  return s.round1_last_event;
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.submit_clp_round3_ranking_internal(p_code text, p_player_token uuid, p_ranking jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  p app_private.room_players%rowtype;
  q app_private.clp_round3_questions%rowtype;
  expected_player uuid;
  valid_count integer;
  submitted_count integer;
  exact_a integer := 0;
  exact_b integer := 0;
  gain_a integer := 0;
  gain_b integer := 0;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_3'
    and expires_at > now()
  limit 1;

  if r.id is null then
    raise exception 'Round not active';
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id
  for update;

  if s.round3_mode <> 'rank' then
    raise exception 'Question closed';
  end if;

  select * into p
  from app_private.room_players
  where room_id = r.id
    and player_token = p_player_token
  limit 1;

  if p.id is null or p.team not in ('A','B') then
    raise exception 'Player not found';
  end if;

  expected_player := app_private.clp_round2_predictor(
    r.id, p.team, s.round3_question_index + 3
  );

  if expected_player is distinct from p.id then
    raise exception 'Not your turn';
  end if;

  select * into q
  from app_private.clp_round3_questions_for(r.id)
  order by position
  offset s.round3_question_index
  limit 1;

  if jsonb_typeof(p_ranking) <> 'array'
     or jsonb_array_length(p_ranking) <> 5 then
    raise exception 'Invalid ranking';
  end if;

  select count(*)
  into valid_count
  from (
    select distinct x.value
    from jsonb_array_elements_text(p_ranking) x(value)
    where exists (
      select 1
      from jsonb_array_elements_text(q.options) o(value)
      where o.value = x.value
    )
  ) valid;

  if valid_count <> 5 then
    raise exception 'Invalid ranking';
  end if;

  if exists (
    select 1
    from app_private.clp_round3_rankings rr
    where rr.room_id = r.id
      and rr.question_key = q.question_key
      and rr.team = p.team
  ) then
    raise exception 'Ranking already locked';
  end if;

  insert into app_private.clp_round3_rankings(
    room_id, question_key, team, player_id, ranking
  )
  values (r.id, q.question_key, p.team, p.id, p_ranking);

  select count(*) into submitted_count
  from app_private.clp_round3_rankings rr
  where rr.room_id = r.id
    and rr.question_key = q.question_key;

  if submitted_count < 2 then
    return jsonb_build_object(
      'type', 'ranking_locked',
      'team', p.team
    );
  end if;

  select count(*)::integer
  into exact_a
  from jsonb_array_elements_text(q.correct_order) with ordinality c(value, ord)
  join app_private.clp_round3_rankings rr
    on rr.room_id = r.id
   and rr.question_key = q.question_key
   and rr.team = 'A'
  join jsonb_array_elements_text(rr.ranking) with ordinality t(value, ord)
    on t.ord = c.ord
   and t.value = c.value;

  select count(*)::integer
  into exact_b
  from jsonb_array_elements_text(q.correct_order) with ordinality c(value, ord)
  join app_private.clp_round3_rankings rr
    on rr.room_id = r.id
   and rr.question_key = q.question_key
   and rr.team = 'B'
  join jsonb_array_elements_text(rr.ranking) with ordinality t(value, ord)
    on t.ord = c.ord
   and t.value = c.value;

  gain_a := exact_a * 15 + case when exact_a = 5 then 25 else 0 end;
  gain_b := exact_b * 15 + case when exact_b = 5 then 25 else 0 end;

  update app_private.clp_game_state
  set
    score_a = score_a + gain_a,
    score_b = score_b + gain_b,
    round3_mode = 'reveal',
    round3_last_event = jsonb_build_object(
      'type', 'round3_reveal',
      'exactA', exact_a,
      'exactB', exact_b,
      'scoreGainA', gain_a,
      'scoreGainB', gain_b
    ),
    updated_at = now()
  where room_id = r.id;

  return jsonb_build_object(
    'type', 'round3_reveal',
    'exactA', exact_a,
    'exactB', exact_b,
    'scoreGainA', gain_a,
    'scoreGainB', gain_b
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.submit_clp_round4_prediction_internal(p_code text, p_player_token uuid, p_answer_value text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  p app_private.room_players%rowtype;
  q app_private.clp_round4_questions%rowtype;
  expected_player uuid;
  valid_answer boolean;
  submitted_count integer;
  least_answer text;
  second_least_answer text;
  gain_a integer := 0;
  gain_b integer := 0;
  pick_a text;
  pick_b text;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_4'
    and expires_at > now()
  limit 1;

  if r.id is null then
    raise exception 'Round not active';
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id
  for update;

  if s.round4_mode <> 'pick' then
    raise exception 'Question closed';
  end if;

  select * into p
  from app_private.room_players
  where room_id = r.id
    and player_token = p_player_token
  limit 1;

  if p.id is null or p.team not in ('A','B') then
    raise exception 'Player not found';
  end if;

  expected_player := app_private.clp_round2_predictor(
    r.id, p.team, s.round4_question_index + 6
  );

  if expected_player is distinct from p.id then
    raise exception 'Not your turn';
  end if;

  select * into q
  from app_private.clp_round4_questions_for(r.id)
  order by position
  offset s.round4_question_index
  limit 1;

  select exists (
    select 1
    from jsonb_array_elements(q.answers) a(elem)
    where a.elem->>'label' = trim(p_answer_value)
  )
  into valid_answer;

  if not valid_answer then
    raise exception 'Invalid prediction';
  end if;

  if exists (
    select 1
    from app_private.clp_round4_predictions pr
    where pr.room_id = r.id
      and pr.question_key = q.question_key
      and pr.team = p.team
  ) then
    raise exception 'Prediction already locked';
  end if;

  insert into app_private.clp_round4_predictions(
    room_id, question_key, team, player_id, answer_value
  )
  values (
    r.id, q.question_key, p.team, p.id, trim(p_answer_value)
  );

  select count(*) into submitted_count
  from app_private.clp_round4_predictions pr
  where pr.room_id = r.id
    and pr.question_key = q.question_key;

  if submitted_count < 2 then
    return jsonb_build_object(
      'type', 'minority_locked',
      'team', p.team
    );
  end if;

  select a.elem->>'label'
  into least_answer
  from jsonb_array_elements(q.answers) a(elem)
  order by (a.elem->>'percent')::integer asc
  limit 1;

  select a.elem->>'label'
  into second_least_answer
  from jsonb_array_elements(q.answers) a(elem)
  order by (a.elem->>'percent')::integer asc
  offset 1
  limit 1;

  select answer_value into pick_a
  from app_private.clp_round4_predictions
  where room_id = r.id
    and question_key = q.question_key
    and team = 'A';

  select answer_value into pick_b
  from app_private.clp_round4_predictions
  where room_id = r.id
    and question_key = q.question_key
    and team = 'B';

  gain_a := case
    when pick_a = least_answer then 60
    when pick_a = second_least_answer then 20
    else 0
  end;

  gain_b := case
    when pick_b = least_answer then 60
    when pick_b = second_least_answer then 20
    else 0
  end;

  update app_private.clp_game_state
  set
    score_a = score_a + gain_a,
    score_b = score_b + gain_b,
    round4_mode = 'reveal',
    round4_last_event = jsonb_build_object(
      'type', 'minority_reveal',
      'leastAnswer', least_answer,
      'secondLeastAnswer', second_least_answer,
      'scoreGainA', gain_a,
      'scoreGainB', gain_b
    ),
    updated_at = now()
  where room_id = r.id;

  return jsonb_build_object(
    'type', 'minority_reveal',
    'leastAnswer', least_answer,
    'secondLeastAnswer', second_least_answer,
    'scoreGainA', gain_a,
    'scoreGainB', gain_b
  );
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.submit_clp_round7_prediction_internal(p_code text, p_player_token uuid, p_answer_value text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q app_private.clp_round7_questions%rowtype;
  p app_private.room_players%rowtype;
  expected_player uuid;
  submitted_count integer;
  pick_a text;
  pick_b text;
  correct_answer text;
  gain_a integer := 0;
  gain_b integer := 0;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and game_phase = 'round_7'
    and expires_at > now()
  limit 1;

  if r.id is null then
    raise exception 'Round not active';
  end if;

  select * into s
  from app_private.clp_game_state
  where room_id = r.id
  for update;

  if s.round7_mode <> 'predict' then
    raise exception 'Predictions closed';
  end if;

  select * into p
  from app_private.room_players
  where room_id = r.id
    and player_token = p_player_token
  limit 1;

  if p.id is null or p.team not in ('A','B') then
    raise exception 'Player not found';
  end if;

  expected_player := app_private.clp_round2_predictor(
    r.id, p.team, s.round7_question_index + 15
  );

  if expected_player is distinct from p.id then
    raise exception 'Not your turn';
  end if;

  select * into q
  from app_private.clp_round7_questions_for(r.id)
  order by position
  offset s.round7_question_index
  limit 1;

  if trim(p_answer_value) not in (q.option_a, q.option_b) then
    raise exception 'Invalid prediction';
  end if;

  if exists (
    select 1
    from app_private.clp_round7_predictions pr
    where pr.room_id = r.id
      and pr.question_key = q.question_key
      and pr.team = p.team
  ) then
    raise exception 'Prediction already locked';
  end if;

  insert into app_private.clp_round7_predictions(
    room_id, question_key, team, player_id, answer_value
  )
  values (
    r.id, q.question_key, p.team, p.id, trim(p_answer_value)
  );

  select count(*) into submitted_count
  from app_private.clp_round7_predictions pr
  where pr.room_id = r.id
    and pr.question_key = q.question_key;

  if submitted_count < 2 then
    return jsonb_build_object(
      'type','duel_locked',
      'team',p.team
    );
  end if;

  select answer_value into pick_a
  from app_private.clp_round7_predictions
  where room_id = r.id
    and question_key = q.question_key
    and team = 'A';

  select answer_value into pick_b
  from app_private.clp_round7_predictions
  where room_id = r.id
    and question_key = q.question_key
    and team = 'B';

  correct_answer := case when q.percent_a >= q.percent_b then q.option_a else q.option_b end;

  gain_a := case when pick_a = correct_answer then 50 else 0 end;
  gain_b := case when pick_b = correct_answer then 50 else 0 end;

  update app_private.clp_game_state
  set
    score_a = score_a + gain_a,
    score_b = score_b + gain_b,
    round7_mode = 'reveal',
    round7_last_event = jsonb_build_object(
      'type','duel_reveal',
      'correctAnswer',correct_answer,
      'scoreGainA',gain_a,
      'scoreGainB',gain_b
    ),
    updated_at = now()
  where room_id = r.id;

  return jsonb_build_object(
    'type','duel_reveal',
    'correctAnswer',correct_answer,
    'scoreGainA',gain_a,
    'scoreGainB',gain_b
  );
end;
$function$;

commit;
