begin;
alter table public.drafts add column planned_day date;
grant insert(planned_day) on public.drafts to authenticated;
revoke delete on public.drafts from authenticated;

-- Não sobrescrever nem apagar alterações feitas no outro dispositivo.
create function public.revise_draft(target uuid,expected bigint,content text,planned date)
returns setof public.drafts language sql security definer set search_path='' as $$
  update public.drafts set body=content,planned_day=planned,revision=revision+1,updated_at=clock_timestamp()
  where id=target and owner_id=auth.uid() and revision=expected returning *;
$$;
create function public.discard_draft(target uuid,expected bigint)
returns setof uuid language sql security definer set search_path='' as $$
  delete from public.drafts where id=target and revision=expected and owner_id=auth.uid() returning id;
$$;
revoke all on function public.revise_draft(uuid,bigint,text,date),public.discard_draft(uuid,bigint) from public,anon;
grant execute on function public.revise_draft(uuid,bigint,text,date),public.discard_draft(uuid,bigint) to authenticated;
commit;
