begin;
create schema if not exists vyora_private;
revoke all on schema vyora_private from public,anon,authenticated;
create table vyora_private.linkedin (
  owner_id uuid primary key references auth.users on delete cascade,
  connection_id uuid not null unique default gen_random_uuid(),
  author text not null check(author ~ '^urn:li:person:[A-Za-z0-9_-]+$'),
  sealed text not null check(length(sealed)>32),
  expires_at timestamptz not null
);
create table vyora_private.oauth (
  nonce uuid primary key,
  owner_id uuid not null references auth.users on delete cascade,
  deadline timestamptz not null default now()+interval '10 minutes'
);
create function public.begin_linkedin() returns uuid language plpgsql security definer set search_path='' as $$
declare ticket uuid;
begin
  delete from vyora_private.oauth where deadline<=now() or owner_id=auth.uid();
  insert into vyora_private.oauth(nonce,owner_id) values(gen_random_uuid(),auth.uid()) returning nonce into ticket;
  return ticket;
end $$;
create function public.consume_linkedin(ticket uuid, actor uuid) returns setof uuid
language sql security definer set search_path='' as $$
  delete from vyora_private.oauth where nonce=ticket and owner_id=actor and deadline>now() returning owner_id;
$$;
alter table public.scheduled_posts add column connection_id uuid;
update public.scheduled_posts set state='cancelled' where state='pending';
create function public.unlink_linkedin() returns void language plpgsql security definer set search_path='' as $$
begin
  delete from vyora_private.linkedin where owner_id=auth.uid();
  delete from vyora_private.oauth where owner_id=auth.uid();
  update public.scheduled_posts set state='cancelled' where owner_id=auth.uid() and state='pending';
end $$;
create function public.link_linkedin(actor uuid, profile text, envelope text, expiry timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if expiry<=now() or not isfinite(expiry) then raise exception 'Sessão vencida'; end if;
  insert into vyora_private.linkedin(owner_id,author,sealed,expires_at) values(actor,profile,envelope,expiry)
    on conflict(owner_id) do update set connection_id=gen_random_uuid(),author=excluded.author,
    sealed=excluded.sealed,expires_at=excluded.expires_at returning connection_id into result;
  update public.scheduled_posts set state='cancelled' where owner_id=actor and state='pending' and connection_id is distinct from result;
  return result;
end $$;
create function public.bind_linkedin() returns trigger language plpgsql security definer set search_path='' as $$
begin
  select connection_id into new.connection_id from vyora_private.linkedin
    where owner_id=new.owner_id and expires_at>new.due_at for share;
  if not found then raise exception 'Conecte um perfil válido para a data escolhida'; end if;
  return new;
end $$;
create trigger bind_profile before insert on public.scheduled_posts for each row execute function public.bind_linkedin();
create function public.delivery_profile(target uuid) returns table(author text,sealed text,expires_at timestamptz)
language sql security definer set search_path='' as $$
  select l.author,l.sealed,l.expires_at from vyora_private.linkedin l join public.scheduled_posts p
  on p.owner_id=l.owner_id and p.connection_id=l.connection_id
  where p.id=target and p.state='sending' and l.expires_at>now();
$$;
create function public.finish_post(target uuid, outcome text, receipt text) returns setof uuid
language sql security definer set search_path='' as $$
  update public.scheduled_posts set state=outcome,remote_id=receipt
  where id=target and state='sending' and outcome in ('published','uncertain','failed')
    and (receipt is null or length(trim(receipt))>0) returning id;
$$;
revoke all on function public.begin_linkedin(),public.unlink_linkedin(),public.bind_linkedin(),
  public.link_linkedin(uuid,text,text,timestamptz),public.consume_linkedin(uuid,uuid),
  public.delivery_profile(uuid),public.finish_post(uuid,text,text) from public,anon,authenticated;
grant execute on function public.begin_linkedin(),public.unlink_linkedin() to authenticated;
grant execute on function public.link_linkedin(uuid,text,text,timestamptz),public.consume_linkedin(uuid,uuid),
  public.delivery_profile(uuid),public.finish_post(uuid,text,text) to service_role;
commit;
