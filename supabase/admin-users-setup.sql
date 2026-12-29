-- ZMAX Global: secure, read-only administrator user directory.
-- Run once in Supabase Dashboard -> SQL Editor.
-- Only authenticated users whose server-managed app_metadata.role is "admin" can call this function.
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  app_role text
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;

  return query
  select
    u.id,
    u.email::text,
    u.created_at,
    u.last_sign_in_at,
    coalesce(u.raw_app_meta_data ->> 'role', 'user')::text
  from auth.users as u
  order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;
