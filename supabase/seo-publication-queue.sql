create table public.zagraj_seo_publication_queue (
 article_slug text primary key references public.zagraj_seo_articles(slug) on delete restrict,
 expected_revision integer not null check(expected_revision>0),
 scheduled_at timestamptz not null,
 status text not null default 'planned' check(status in ('planned','ready','processing','published','failed','cancelled','stale')),
 quality_checked_at timestamptz,
 attempts integer not null default 0 check(attempts>=0),
 last_error text check(length(last_error)<=2000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(status not in ('ready','processing','published') or quality_checked_at is not null)
);
create index zagraj_seo_queue_due_idx on public.zagraj_seo_publication_queue(scheduled_at) where status='ready';
alter table public.zagraj_seo_publication_queue enable row level security;
revoke all on public.zagraj_seo_publication_queue from public,anon,authenticated,service_role;
create table public.zagraj_seo_automation_settings (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 articles_per_week integer not null default 3 check(articles_per_week between 1 and 5),
 seasonal_content boolean not null default true,
 refresh_existing boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.zagraj_seo_automation_settings enable row level security;
revoke all on public.zagraj_seo_automation_settings from public,anon,authenticated,service_role;
insert into public.zagraj_seo_automation_settings(singleton) values(true);
