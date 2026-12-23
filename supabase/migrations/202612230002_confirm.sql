begin;
-- A identidade exibida deve ser a mesma usada no momento da reserva.
create function public.linkedin_status()
returns table(connection_id uuid,author text,expires_at timestamptz)
language sql security definer set search_path='' as $$
  select l.connection_id,l.author,l.expires_at from vyora_private.linkedin l where owner_id=auth.uid();
$$;
create function public.confirm_linkedin_post(target uuid,expected bigint,due timestamptz,request uuid,connection uuid)
returns uuid language plpgsql security definer set search_path='' as $$
begin
  perform 1 from vyora_private.linkedin
  where owner_id=auth.uid() and connection_id=connection and expires_at>due for share;
  if not found then raise exception 'O perfil mudou. Confira a autorização.'; end if;
  return public.schedule_draft(target,expected,due,request);
end $$;
revoke execute on function public.schedule_draft(uuid,bigint,timestamptz,uuid) from authenticated;
revoke all on function public.linkedin_status(),public.confirm_linkedin_post(uuid,bigint,timestamptz,uuid,uuid) from public,anon;
grant execute on function public.linkedin_status(),public.confirm_linkedin_post(uuid,bigint,timestamptz,uuid,uuid) to authenticated;
commit;
