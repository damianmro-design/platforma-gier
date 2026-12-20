begin;
insert into public.zagraj_seo_categories(slug,name) values
('domowki','Domówki i imprezy'),('gry-na-telefon','Gry na telefon'),('teleturnieje','Teleturnieje w domu'),('gry-towarzyskie','Gry towarzyskie'),('gry-dla-dwojga','Gry dla dwojga'),('okazje','Okazje specjalne');
create function public.zagraj_articles_admin_list()
returns setof public.zagraj_seo_articles language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 return query select a.* from public.zagraj_seo_articles a order by a.updated_at desc;
end $$;
create function public.zagraj_articles_history(p_slug text)
returns setof public.zagraj_seo_article_history language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 return query select h.* from public.zagraj_seo_article_history h where h.article_slug=p_slug order by h.revision desc;
end $$;
revoke all on function public.zagraj_articles_admin_list(),public.zagraj_articles_history(text) from public,anon,authenticated;
grant execute on function public.zagraj_articles_admin_list(),public.zagraj_articles_history(text) to authenticated;
commit;
