begin;
create table public.scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  request_id uuid not null,
  draft_id uuid not null,
  revision bigint not null,
  body text not null,
  due_at timestamptz not null,
  state text not null default 'pending' check (state in ('pending','sending','published','cancelled','uncertain','failed')),
  started_at timestamptz,
  remote_id text unique,
  unique(owner_id,request_id),
  check ((state='published') = (remote_id is not null))
);
create index upcoming_posts on public.scheduled_posts(due_at,id) where state='pending';
alter table public.scheduled_posts enable row level security;
revoke all on public.scheduled_posts from public, anon, authenticated;
grant select on public.scheduled_posts to authenticated;
create policy read_own_posts on public.scheduled_posts for select to authenticated
  using (owner_id=(select auth.uid()));

create function public.schedule_draft(target uuid, expected bigint, due timestamptz, request uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  select id into result from public.scheduled_posts where owner_id=auth.uid() and request_id=request
    and draft_id=target and revision=expected and due_at=due;
  if found then return result; end if;
  if due <= now() or not isfinite(due) then raise exception 'Horário inválido'; end if;
  insert into public.scheduled_posts(owner_id,request_id,draft_id,revision,body,due_at)
    select owner_id,request,id,revision,body,due from public.drafts
    where owner_id=auth.uid() and id=target and revision=expected
    on conflict(owner_id,request_id) do nothing returning id into result;
  if result is null then raise exception 'Conflito de agendamento'; end if;
  return result;
end $$;

create function public.cancel_post(target uuid) returns setof uuid
language sql security definer set search_path='' as $$
  update public.scheduled_posts set state='cancelled'
  where owner_id=auth.uid() and id=target and state='pending' returning id;
$$;

-- Uso exclusivo do processador. Uma resposta perdida exige conciliação manual.
create function public.claim_post() returns setof public.scheduled_posts
language plpgsql security definer set search_path='' as $$
begin
  update public.scheduled_posts set state='uncertain'
    where state='sending' and started_at < now()-interval '15 minutes';
  return query
    update public.scheduled_posts set state='sending',started_at=clock_timestamp()
    where id=(select id from public.scheduled_posts where state='pending' and due_at<=now()
      order by due_at,id limit 1 for update skip locked)
    returning *;
end $$;
revoke all on function public.claim_post() from public,anon,authenticated;
grant execute on function public.claim_post() to service_role;
revoke all on function public.schedule_draft(uuid,bigint,timestamptz,uuid),public.cancel_post(uuid) from public,anon;
grant execute on function public.schedule_draft(uuid,bigint,timestamptz,uuid),public.cancel_post(uuid) to authenticated;
commit;
