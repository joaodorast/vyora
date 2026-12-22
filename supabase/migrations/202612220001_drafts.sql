begin;
create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000 and body ~ '[^[:space:]]'),
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
create index drafts_owner_recent on public.drafts(owner_id, updated_at desc);
alter table public.drafts enable row level security;
revoke all on public.drafts from public, anon, authenticated;
grant select, insert (body), delete on public.drafts to authenticated;
create policy own_drafts on public.drafts to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- O cliente envia a revisão que leu. Zero linhas significa conflito ou falta de acesso.
create function public.edit_draft(target uuid, expected bigint, content text)
returns setof public.drafts
language sql security definer set search_path = ''
as $$
  update public.drafts set body = content, revision = revision + 1, updated_at = clock_timestamp()
  where id = target and owner_id = auth.uid() and revision = expected
  returning *;
$$;
revoke all on function public.edit_draft(uuid, bigint, text) from public, anon;
grant execute on function public.edit_draft(uuid, bigint, text) to authenticated;
commit;
