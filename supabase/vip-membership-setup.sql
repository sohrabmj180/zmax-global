-- ZMAX Global VIP membership management
-- Run once in Supabase SQL Editor. Memberships are granted/revoked manually by an administrator.
create table if not exists public.vip_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table public.vip_memberships enable row level security;
revoke all on table public.vip_memberships from anon, authenticated;

create or replace function public.admin_list_vip_members()
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean
)
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  return query
  select u.id, u.email::text, u.created_at, v.starts_at, v.expires_at,
         coalesce(v.expires_at > now(), false)
  from auth.users u
  left join public.vip_memberships v on v.user_id = u.id
  order by u.created_at desc;
end;
$$;

create or replace function public.admin_set_vip_membership(
  p_user_id uuid,
  p_days integer,
  p_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_expiry timestamptz;
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_user_id is null or p_active is null then
    raise exception 'User and membership status are required';
  end if;
  if p_active and (p_days is null or p_days < 1 or p_days > 3650) then
    raise exception 'Membership duration must be between 1 and 3650 days';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'User not found';
  end if;

  if p_active then
    v_expiry := now() + make_interval(days => p_days);
    insert into public.vip_memberships(user_id, starts_at, expires_at, updated_at, updated_by)
    values (p_user_id, now(), v_expiry, now(), auth.uid())
    on conflict (user_id) do update
      set starts_at = excluded.starts_at,
          expires_at = excluded.expires_at,
          updated_at = now(),
          updated_by = auth.uid();
  else
    update public.vip_memberships
       set expires_at = now(), updated_at = now(), updated_by = auth.uid()
     where user_id = p_user_id;
    v_expiry := now();
  end if;

  return jsonb_build_object('user_id', p_user_id, 'active', p_active, 'expires_at', v_expiry);
end;
$$;

create or replace function public.my_vip_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_starts timestamptz;
  v_expires timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select starts_at, expires_at into v_starts, v_expires
    from public.vip_memberships where user_id = auth.uid();
  return jsonb_build_object(
    'is_active', coalesce(v_expires > now(), false),
    'starts_at', v_starts,
    'expires_at', v_expires
  );
end;
$$;

revoke all on function public.admin_list_vip_members() from public;
revoke all on function public.admin_set_vip_membership(uuid, integer, boolean) from public;
revoke all on function public.my_vip_status() from public;
grant execute on function public.admin_list_vip_members() to authenticated;
grant execute on function public.admin_set_vip_membership(uuid, integer, boolean) to authenticated;
grant execute on function public.my_vip_status() to authenticated;
