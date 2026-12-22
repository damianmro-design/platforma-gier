-- Sklep zaGRAj (projekt auth: ggxfccvrswbnxfuavnht). Wymaga zagraj-tokens.sql i zagraj-public-profile.sql.
-- Za żetony: okładki profilu (na stałe) i prezenty dla innych graczy (widoczne na ich profilu).
-- Ceny i katalog są tylko w bazie, więc gracz nie może zmienić ceny.

create table if not exists public.zagraj_shop_items (
 id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
 category text not null check (category in ('cover','gift')),
 name text not null check (char_length(name) between 1 and 40),
 price integer not null check (price between 1 and 100000),
 sort_order integer not null default 0,
 active boolean not null default true
);
alter table public.zagraj_shop_items add column if not exists unlock_level integer check (unlock_level is null or unlock_level between 1 and 15);
alter table public.zagraj_shop_items drop constraint if exists zagraj_shop_items_price_check;
alter table public.zagraj_shop_items add constraint zagraj_shop_items_price_check check (price between 0 and 100000 and (price > 0 or unlock_level is not null));
alter table public.zagraj_shop_items enable row level security;
revoke all on public.zagraj_shop_items from public, anon, authenticated;

-- Darmowe okładki za poziom (unlock_level) i okładki za żetony.
insert into public.zagraj_shop_items(id,category,name,price,sort_order,unlock_level) values
 ('cover-mint','cover','Mięta',0,1,2),
 ('cover-lavender','cover','Lawenda',0,2,4),
 ('cover-volcano','cover','Wulkan',0,3,6),
 ('cover-galaxy','cover','Galaktyka',0,4,10)
on conflict (id) do update set category=excluded.category, name=excluded.name, price=excluded.price, sort_order=excluded.sort_order, unlock_level=excluded.unlock_level;
insert into public.zagraj_shop_items(id,category,name,price,sort_order) values
 ('cover-neon','cover','Neon',150,10),
 ('cover-ocean','cover','Ocean',150,20),
 ('cover-sunset','cover','Zachód słońca',250,30),
 ('cover-retro','cover','Retro',300,40),
 ('cover-night','cover','Nocne miasto',400,50),
 ('cover-legend','cover','Legenda',600,60),
 ('gift-coffee','gift','Kawa',20,10),
 ('gift-pizza','gift','Pizza',30,20),
 ('gift-pad','gift','Pad',50,30),
 ('gift-rose','gift','Róża',40,40),
 ('gift-cake','gift','Tort',60,50),
 ('gift-bear','gift','Miś',70,60),
 ('gift-cup','gift','Puchar',80,70),
 ('gift-diamond','gift','Diament',200,80)
on conflict (id) do update set category=excluded.category, name=excluded.name, price=excluded.price, sort_order=excluded.sort_order;

create table if not exists public.zagraj_shop_owned (
 user_id uuid not null references auth.users(id) on delete cascade,
 item_id text not null references public.zagraj_shop_items(id),
 bought_at timestamptz not null default now(),
 primary key (user_id, item_id)
);
alter table public.zagraj_shop_owned enable row level security;
revoke all on public.zagraj_shop_owned from public, anon, authenticated;

create table if not exists public.zagraj_profile_cover (
 user_id uuid primary key references auth.users(id) on delete cascade,
 item_id text not null references public.zagraj_shop_items(id)
);
alter table public.zagraj_profile_cover enable row level security;
revoke all on public.zagraj_profile_cover from public, anon, authenticated;

create table if not exists public.zagraj_gifts (
 id bigint generated always as identity primary key,
 sender_id uuid references auth.users(id) on delete set null,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 item_id text not null references public.zagraj_shop_items(id),
 hidden boolean not null default false,
 created_at timestamptz not null default now(),
 check (sender_id is null or sender_id <> recipient_id)
);
create index if not exists zagraj_gifts_recipient on public.zagraj_gifts(recipient_id, id desc);
create index if not exists zagraj_gifts_sender_day on public.zagraj_gifts(sender_id, created_at);
alter table public.zagraj_gifts enable row level security;
revoke all on public.zagraj_gifts from public, anon, authenticated;

create or replace function public.zagraj_require_player() returns uuid
language plpgsql stable set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'AUTH_REQUIRED'; end if;
 return auth.uid();
end $$;
revoke all on function public.zagraj_require_player() from public, anon, authenticated;

-- Pobiera żetony. Wywoływać tylko z funkcji sklepu, pod blokadą gracza.
create or replace function public.zagraj_spend_tokens(p_user uuid, p_amount integer, p_key text, p_label text) returns integer
language plpgsql security definer set search_path='' as $$
declare v_balance integer;
begin
 select coalesce(sum(amount),0) into v_balance from public.zagraj_token_ledger where user_id=p_user;
 if v_balance < p_amount then raise exception 'NOT_ENOUGH_TOKENS'; end if;
 insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label) values(p_user,'spend',p_key,-p_amount,left(p_label,80));
 return v_balance - p_amount;
end $$;
revoke all on function public.zagraj_spend_tokens(uuid,integer,text,text) from public, anon, authenticated, service_role;

create or replace function public.zagraj_cover_available(p_user uuid, p_item text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.zagraj_shop_owned o where o.user_id=p_user and o.item_id=p_item)
  or exists(select 1 from public.zagraj_shop_items i where i.id=p_item and i.active and i.category='cover' and i.unlock_level is not null
   and i.unlock_level <= coalesce((select verified_level from public.zagraj_reward_levels where user_id=p_user),1))
$$;
revoke all on function public.zagraj_cover_available(uuid,text) from public, anon, authenticated;

create or replace function public.zagraj_shop_buy(p_item text) returns integer
language plpgsql security definer set search_path='' as $$
declare v_user uuid := public.zagraj_require_player(); v_item record; v_left integer;
begin
 select * into v_item from public.zagraj_shop_items where id=p_item and active and category='cover' and unlock_level is null;
 if not found then raise exception 'ITEM_NOT_FOUND'; end if;
 perform pg_advisory_xact_lock(hashtextextended('zagraj_tokens:'||v_user::text, 0));
 if exists(select 1 from public.zagraj_shop_owned where user_id=v_user and item_id=p_item) then raise exception 'ALREADY_OWNED'; end if;
 v_left := public.zagraj_spend_tokens(v_user, v_item.price, 'spend:cover:'||p_item, v_item.name);
 insert into public.zagraj_shop_owned(user_id,item_id) values(v_user,p_item);
 insert into public.zagraj_profile_cover(user_id,item_id) values(v_user,p_item) on conflict(user_id) do update set item_id=excluded.item_id;
 return v_left;
end $$;
revoke all on function public.zagraj_shop_buy(text) from public, anon, authenticated;
grant execute on function public.zagraj_shop_buy(text) to authenticated;

create or replace function public.zagraj_shop_set_cover(p_item text) returns void
language plpgsql security definer set search_path='' as $$
declare v_user uuid := public.zagraj_require_player();
begin
 if p_item is null then delete from public.zagraj_profile_cover where user_id=v_user; return; end if;
 if not public.zagraj_cover_available(v_user,p_item) then raise exception 'NOT_OWNED'; end if;
 insert into public.zagraj_profile_cover(user_id,item_id) values(v_user,p_item) on conflict(user_id) do update set item_id=excluded.item_id;
end $$;
revoke all on function public.zagraj_shop_set_cover(text) from public, anon, authenticated;
grant execute on function public.zagraj_shop_set_cover(text) to authenticated;

-- Prezent: do 10 dziennie od jednej osoby i do 3 dziennie dla tej samej osoby. Bez blokad między graczami.
create or replace function public.zagraj_send_gift(p_recipient uuid, p_item text) returns integer
language plpgsql security definer set search_path='' as $$
declare v_user uuid := public.zagraj_require_player(); v_item record; v_left integer; v_gift bigint;
begin
 if p_recipient is null or p_recipient=v_user then raise exception 'INVALID_RECIPIENT'; end if;
 if not exists(select 1 from auth.users u where u.id=p_recipient and coalesce(u.is_anonymous,false)=false and u.deleted_at is null) then raise exception 'INVALID_RECIPIENT'; end if;
 if exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=v_user and b.blocked_id=p_recipient) or (b.blocker_id=p_recipient and b.blocked_id=v_user)) then raise exception 'INVALID_RECIPIENT'; end if;
 select * into v_item from public.zagraj_shop_items where id=p_item and active and category='gift';
 if not found then raise exception 'ITEM_NOT_FOUND'; end if;
 perform pg_advisory_xact_lock(hashtextextended('zagraj_tokens:'||v_user::text, 0));
 if (select count(*) from public.zagraj_gifts where sender_id=v_user and created_at>now()-interval '1 day')>=10 then raise exception 'GIFT_LIMIT'; end if;
 if (select count(*) from public.zagraj_gifts where sender_id=v_user and recipient_id=p_recipient and created_at>now()-interval '1 day')>=3 then raise exception 'GIFT_LIMIT'; end if;
 insert into public.zagraj_gifts(sender_id,recipient_id,item_id) values(v_user,p_recipient,p_item) returning id into v_gift;
 v_left := public.zagraj_spend_tokens(v_user, v_item.price, 'spend:gift:'||v_gift, v_item.name);
 return v_left;
end $$;
revoke all on function public.zagraj_send_gift(uuid,text) from public, anon, authenticated;
grant execute on function public.zagraj_send_gift(uuid,text) to authenticated;

-- Obdarowany może ukryć prezent na swoim profilu.
create or replace function public.zagraj_hide_gift(p_gift bigint) returns void
language plpgsql security definer set search_path='' as $$
declare v_user uuid := public.zagraj_require_player();
begin
 update public.zagraj_gifts set hidden=true where id=p_gift and recipient_id=v_user;
end $$;
revoke all on function public.zagraj_hide_gift(bigint) from public, anon, authenticated;
grant execute on function public.zagraj_hide_gift(bigint) to authenticated;

create or replace function public.zagraj_shop_state() returns jsonb
language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then null else jsonb_build_object(
  'balance', coalesce((select sum(amount) from public.zagraj_token_ledger where user_id=auth.uid()),0),
  'cover', (select item_id from public.zagraj_profile_cover where user_id=auth.uid()),
  'level', coalesce((select verified_level from public.zagraj_reward_levels where user_id=auth.uid()),1),
  'items', coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'category',i.category,'name',i.name,'price',i.price,'unlockLevel',i.unlock_level,
     'owned', public.zagraj_cover_available(auth.uid(),i.id)) order by i.category, i.sort_order)
   from public.zagraj_shop_items i where i.active),'[]'::jsonb),
  'giftsSentToday', (select count(*) from public.zagraj_gifts where sender_id=auth.uid() and created_at>now()-interval '1 day')
 ) end
$$;
revoke all on function public.zagraj_shop_state() from public, anon, authenticated;
grant execute on function public.zagraj_shop_state() to authenticated;

create or replace function public.zagraj_public_profile(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_me uuid := auth.uid(); v_result jsonb; v_friend text;
begin
 if v_me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_user is null then return null; end if;
 if not exists(select 1 from auth.users u where u.id=p_user and coalesce(u.is_anonymous,false)=false and u.deleted_at is null) then return null; end if;
 if p_user<>v_me and exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=v_me and b.blocked_id=p_user) or (b.blocker_id=p_user and b.blocked_id=v_me)) then return null; end if;

 select case when p_user=v_me then 'self'
  when f.status='accepted' then 'friend'
  when f.status is not null and f.requested_by=v_me then 'outgoing'
  when f.status is not null then 'incoming' else 'none' end
 into v_friend
 from (select 1) one
 left join public.zagraj_friendships f on f.user_a=least(v_me,p_user) and f.user_b=greatest(v_me,p_user);

 select jsonb_build_object(
  'userId', p_user,
  'displayName', coalesce(nullif(btrim(pp.display_name),''), nullif(btrim(pcs.display_name),''), 'Gracz'),
  'avatar', coalesce(pp.avatar,'avatar-01'),
  'frame', public.zagraj_visible_profile_frame(p_user),
  'memberSince', to_char(date_trunc('month', u.created_at), 'YYYY-MM'),
  'moodPreset', b.mood_preset,
  'moodCustom', b.mood_custom,
  'about', b.about,
  'favoriteGame', b.favorite_game,
  'friendStatus', v_friend,
  'canMessage', p_user<>v_me and (coalesce(s.contact_mode,'none')='everyone' or v_friend='friend'),
  'active', p_user<>v_me and v_friend='friend' and coalesce(s.share_activity,false)
            and exists(select 1 from public.zagadaj_activity a where a.user_id=p_user and a.seen_at>now()-interval '90 seconds'),
  'cover', (select c.item_id from public.zagraj_profile_cover c where c.user_id=p_user and public.zagraj_cover_available(p_user,c.item_id)),
  'giftsTotal', (select count(*) from public.zagraj_gifts gf where gf.recipient_id=p_user and not gf.hidden),
  'gifts', coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'item',x.item_id,'at',x.created_at,
      'fromId', case when x.blocked then null else x.sender_id end,
      'fromName', case when x.blocked then 'Gracz' else coalesce(nullif(btrim(sp.display_name),''),'Gracz') end) order by x.id desc)
     from (select gf.*, exists(select 1 from public.zagadaj_blocks bb where (bb.blocker_id=v_me and bb.blocked_id=gf.sender_id) or (bb.blocker_id=gf.sender_id and bb.blocked_id=v_me)) as blocked
           from public.zagraj_gifts gf where gf.recipient_id=p_user and not gf.hidden order by gf.id desc limit 12) x
     left join public.player_profiles sp on sp.user_id=x.sender_id), '[]'::jsonb),
  'polowanie', jsonb_build_object('games', coalesce(pcs.games_completed,0), 'wins', coalesce(pcs.wins,0), 'badges', coalesce(pcs.badges_count,0)),
  'polowanieBadges', coalesce((select jsonb_agg(jsonb_build_object('code',bc.code,'title',bc.title,'icon',bc.icon) order by bc.sort_order)
     from public.player_badges pb join public.badge_catalog bc on bc.code=pb.badge_code where pb.auth_user_id=p_user), '[]'::jsonb)
 ) into v_result
 from auth.users u
 left join public.player_profiles pp on pp.user_id=u.id
 left join public.player_career_stats pcs on pcs.auth_user_id=u.id
 left join public.zagraj_profile_bio b on b.user_id=u.id
 left join public.zagadaj_settings s on s.user_id=u.id
 where u.id=p_user;
 return v_result;
end $$;
revoke all on function public.zagraj_public_profile(uuid) from public, anon, authenticated;
grant execute on function public.zagraj_public_profile(uuid) to authenticated;
