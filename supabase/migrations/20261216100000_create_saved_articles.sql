-- saved_articles: converted articles a signed-in user saved. Owner-only.
-- One row per (user, url): saving the same url again refreshes the row (see save_article).
create table public.saved_articles (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  title text not null,
  author text not null default '',
  domain text not null default '',
  published text not null default '',
  markdown text not null,
  saved_at timestamptz not null default now(),
  primary key (id),
  unique (user_id, url)
);

-- The list reads one user's rows newest first.
create index saved_articles_user_id_saved_at_idx
  on public.saved_articles (user_id, saved_at desc);

alter table public.saved_articles enable row level security;

-- Least privilege: signed-in users read and delete their rows, and write only the article columns.
-- anon gets nothing. id and the owner of an existing row are never rewritable.
revoke all on table public.saved_articles from anon, authenticated;
grant select, delete on table public.saved_articles to authenticated;
grant insert (user_id, url, title, author, domain, published, markdown)
  on table public.saved_articles to authenticated;
grant update (title, author, domain, published, markdown, saved_at)
  on table public.saved_articles to authenticated;

create policy "Users can view their own saved articles"
on public.saved_articles for select
to authenticated
using ( (select auth.uid()) = user_id );

create policy "Users can save their own articles"
on public.saved_articles for insert
to authenticated
with check ( (select auth.uid()) = user_id );

create policy "Users can update their own saved articles"
on public.saved_articles for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );

create policy "Users can delete their own saved articles"
on public.saved_articles for delete
to authenticated
using ( (select auth.uid()) = user_id );

-- Save or refresh in one atomic statement. Returns true when a new row was created,
-- false when an existing row for the same url was refreshed and moved to the top of the list.
-- SECURITY INVOKER: the caller's grants and RLS apply, so it can only touch the caller's rows.
create function public.save_article(
  p_url text,
  p_title text,
  p_author text,
  p_domain text,
  p_published text,
  p_markdown text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_created boolean;
begin
  insert into public.saved_articles (user_id, url, title, author, domain, published, markdown)
  values ((select auth.uid()), p_url, p_title, p_author, p_domain, p_published, p_markdown)
  on conflict (user_id, url) do update
    set title = excluded.title,
        author = excluded.author,
        domain = excluded.domain,
        published = excluded.published,
        markdown = excluded.markdown,
        saved_at = now()
  returning (xmax = 0) into v_created;

  return v_created;
end;
$$;

revoke execute on function public.save_article(text, text, text, text, text, text) from public, anon;
grant execute on function public.save_article(text, text, text, text, text, text) to authenticated;
