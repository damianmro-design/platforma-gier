-- Okładka „Ekipa Grasia” za pierwszą skuteczną zaproszoną osobę.
-- Baza kont (ggxfccvrswbnxfuavnht), po zagraj-shop.sql i zagraj-polecenia.sql. Uruchamiać dopiero po zgodzie właściciela, PRZED publikacją strony.
-- active=false: nie da się jej kupić i nie ma jej na liście z ceną. Własność zapisuje tylko wyzwalacz poniżej.
begin;
-- Nie ustawiaj się w kolejce przed graczami: gdy tabela jest zajęta, przerwij i spróbuj później.
set local lock_timeout = '1s';

insert into public.zagraj_shop_items(id,category,name,price,sort_order,active)
values('cover-crew','cover','Ekipa Grasia',1,100,false)
on conflict (id) do update set name=excluded.name, active=false;

create or replace function public.zagraj_grant_referral_cover()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  insert into public.zagraj_shop_owned(user_id,item_id) values(new.inviter_id,'cover-crew') on conflict do nothing;
  return null;
end;
$$;
revoke all on function public.zagraj_grant_referral_cover() from public, anon, authenticated;

drop trigger if exists zagraj_grant_referral_cover on public.zagraj_referrals;
create trigger zagraj_grant_referral_cover after update of rewarded_at on public.zagraj_referrals
for each row when (old.rewarded_at is null and new.rewarded_at is not null) execute function public.zagraj_grant_referral_cover();

-- Osoby, które skutecznie zaprosiły kogoś przed dodaniem okładki.
insert into public.zagraj_shop_owned(user_id,item_id)
select distinct inviter_id,'cover-crew' from public.zagraj_referrals where rewarded_at is not null
on conflict do nothing;

commit;
