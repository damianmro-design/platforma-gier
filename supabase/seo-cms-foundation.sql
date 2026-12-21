-- Review and apply to the shared zaGRAj auth/catalog database only.
begin;
create table public.zagraj_seo_categories (
 slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 name text not null check (length(trim(name)) between 1 and 100)
);
create table public.zagraj_seo_articles (
 slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 draft jsonb not null check (jsonb_typeof(draft) = 'object'),
 draft_state text not null default 'draft' check (draft_state in ('draft','submitted','published')),
 revision integer not null default 1 check (revision > 0),
 updated_at timestamptz not null default now()
);
-- Public snapshots deliberately contain no drafts or staff identifiers.
create table public.zagraj_seo_published (
 slug text primary key references public.zagraj_seo_articles(slug),
 category_slug text not null references public.zagraj_seo_categories(slug),
 title text not null check (length(trim(title)) between 1 and 180),
 description text not null check (length(trim(description)) between 1 and 180),
 body_markdown text not null check (length(trim(body_markdown)) between 1 and 100000),
 seo_title text not null check (length(trim(seo_title)) between 1 and 70),
 published_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.zagraj_seo_article_games (
 article_slug text references public.zagraj_seo_published(slug) on delete cascade,
 game_slug text references public.zagraj_catalog_games(slug),
 primary key(article_slug,game_slug)
);
create table public.zagraj_seo_article_history (
 article_slug text references public.zagraj_seo_articles(slug),
 revision integer not null,
 payload jsonb not null,
 created_at timestamptz not null default now(),
 primary key(article_slug,revision)
);
alter table public.zagraj_seo_categories enable row level security;
alter table public.zagraj_seo_articles enable row level security;
alter table public.zagraj_seo_published enable row level security;
alter table public.zagraj_seo_article_games enable row level security;
alter table public.zagraj_seo_article_history enable row level security;
revoke all on public.zagraj_seo_categories, public.zagraj_seo_articles, public.zagraj_seo_published, public.zagraj_seo_article_games, public.zagraj_seo_article_history from public, anon, authenticated;
grant select on public.zagraj_seo_categories, public.zagraj_seo_published, public.zagraj_seo_article_games to anon, authenticated;
create policy seo_categories_read on public.zagraj_seo_categories for select to anon, authenticated using (true);
create policy seo_published_read on public.zagraj_seo_published for select to anon, authenticated using (published_at <= now());
create policy seo_links_read on public.zagraj_seo_article_games for select to anon, authenticated using (exists (select 1 from public.zagraj_seo_published p where p.slug=article_slug and p.published_at <= now()));
-- No client write privileges until authorized editorial operations are implemented.
commit;
