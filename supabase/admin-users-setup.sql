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


-- ZMAX Global: VIP subscription management.
-- Run this file in Supabase Dashboard -> SQL Editor.
-- Existing admin_list_users() remains available for backward compatibility.

create table if not exists public.user_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'vip')),
  status text not null default 'inactive' check (status in ('active', 'inactive', 'cancelled')),
  expires_at timestamptz,
  note text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.user_access enable row level security;
revoke all on table public.user_access from anon, authenticated, public;

create or replace function public.admin_list_users_v2()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  app_role text,
  plan text,
  subscription_status text,
  expires_at timestamptz,
  note text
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
  select
    u.id,
    u.email::text,
    u.created_at,
    u.last_sign_in_at,
    coalesce(u.raw_app_meta_data ->> 'role', 'user')::text,
    coalesce(a.plan, 'free')::text,
    case when a.status = 'active' and a.expires_at is not null and a.expires_at <= now() then 'expired' else coalesce(a.status, 'inactive') end::text,
    a.expires_at,
    coalesce(a.note, '')::text
  from auth.users as u
  left join public.user_access as a on a.user_id = u.id
  order by u.created_at desc;
end;
$$;

create or replace function public.admin_save_user_access(
  p_user_id uuid,
  p_plan text,
  p_status text,
  p_expires_at timestamptz,
  p_note text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_note text := coalesce(p_note, '');
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if p_user_id is null then
    raise exception 'User ID is required';
  end if;
  if p_plan is null or p_plan not in ('free', 'vip') then
    raise exception 'Invalid subscription plan';
  end if;
  if p_status is null or p_status not in ('active', 'inactive', 'cancelled') then
    raise exception 'Invalid subscription status';
  end if;
  if p_status = 'active' and p_expires_at is not null and p_expires_at <= now() then
    raise exception 'An active subscription must have a future expiry date';
  end if;
  if length(v_note) > 300 then
    raise exception 'Note must be 300 characters or fewer';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'User not found';
  end if;

  insert into public.user_access(user_id, plan, status, expires_at, note, updated_at)
  values (p_user_id, p_plan, p_status, p_expires_at, v_note, now())
  on conflict (user_id) do update set
    plan = excluded.plan,
    status = excluded.status,
    expires_at = excluded.expires_at,
    note = excluded.note,
    updated_at = now();

  return true;
end;
$$;

revoke all on function public.admin_list_users_v2() from public;
revoke all on function public.admin_save_user_access(uuid, text, text, timestamptz, text) from public;
grant execute on function public.admin_list_users_v2() to authenticated;
grant execute on function public.admin_save_user_access(uuid, text, text, timestamptz, text) to authenticated;


-- Let a signed-in member view only their own subscription status.
create or replace function public.get_my_subscription()
returns table (
  plan text,
  subscription_status text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  return query
  select
    coalesce(a.plan, 'free')::text,
    case
      when a.status = 'active' and a.expires_at is not null and a.expires_at <= now() then 'expired'
      else coalesce(a.status, 'inactive')
    end::text,
    a.expires_at
  from (select v_user_id as id) as signed_in
  left join public.user_access as a on a.user_id = signed_in.id;
end;
$$;

revoke all on function public.get_my_subscription() from public;
grant execute on function public.get_my_subscription() to authenticated;
