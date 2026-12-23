begin;
create table vyora_private.ai_usage(
  account uuid primary key references auth.users(id) on delete cascade,
  used_on date not null,
  attempts integer not null check(attempts between 1 and 10)
);
revoke all on vyora_private.ai_usage from public,anon,authenticated;
create function public.reserve_caption(actor uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare today date := (now() at time zone 'UTC')::date;
begin
  insert into vyora_private.ai_usage as usage(account,used_on,attempts)
    values(actor,today,1)
    on conflict(account) do update set used_on=today,
      attempts=case when usage.used_on=today then usage.attempts+1 else 1 end
    where usage.used_on<today or usage.attempts<10;
  return found;
end $$;
revoke all on function public.reserve_caption(uuid) from public,anon,authenticated;
grant execute on function public.reserve_caption(uuid) to service_role;
commit;
