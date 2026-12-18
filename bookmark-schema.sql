create table if not exists public.svecha_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  work text not null check (work in (
    'violin', 'dog', 'sisters', 'nose', 'coat', 'inspector', 'heart', 'eggs',
    'master', 'idiot', 'crime', 'brothers', 'listen', 'cloud', 'meetings'
  )),
  bookmark jsonb check (bookmark is null or (jsonb_typeof(bookmark) = 'object' and octet_length(bookmark::text) < 2048)),
  changed_at bigint not null check (changed_at > 0),
  primary key (user_id, work)
);

alter table public.svecha_bookmarks enable row level security;
revoke all on public.svecha_bookmarks from anon, authenticated;
grant select, insert, update on public.svecha_bookmarks to authenticated;

drop policy if exists "Own bookmarks" on public.svecha_bookmarks;
create policy "Own bookmarks" on public.svecha_bookmarks
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.save_svecha_bookmarks(updates jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.svecha_bookmarks as saved (user_id, work, bookmark, changed_at)
  select auth.uid(), incoming.work, incoming.bookmark, incoming.changed_at
  from pg_catalog.jsonb_to_recordset(updates) as incoming(work text, bookmark jsonb, changed_at bigint)
  on conflict (user_id, work) do update
  set bookmark = excluded.bookmark, changed_at = excluded.changed_at
  where saved.changed_at < excluded.changed_at;
$$;

revoke execute on function public.save_svecha_bookmarks(jsonb) from public, anon;
grant execute on function public.save_svecha_bookmarks(jsonb) to authenticated;
