-- ZMAX Global: secure administrator-managed public site settings.
-- Run once in Supabase Dashboard -> SQL Editor.
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  announcement_enabled boolean not null default false,
  announcement_text text not null default '',
  telegram_url text not null default '',
  support_url text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
revoke all on table public.site_settings from anon, authenticated, public;

create or replace function public.admin_get_site_settings()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  return coalesce(
    (select jsonb_build_object(
      'announcement_enabled', announcement_enabled,
      'announcement_text', announcement_text,
      'telegram_url', telegram_url,
      'support_url', support_url,
      'updated_at', updated_at
    ) from public.site_settings where id = 1),
    jsonb_build_object(
      'announcement_enabled', false,
      'announcement_text', '',
      'telegram_url', '',
      'support_url', ''
    )
  );
end;
$$;

create or replace function public.admin_save_site_settings(
  p_announcement_enabled boolean,
  p_announcement_text text,
  p_telegram_url text,
  p_support_url text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_telegram text := coalesce(nullif(btrim(p_telegram_url), ''), '');
  v_support text := coalesce(nullif(btrim(p_support_url), ''), '');
  v_text text := coalesce(p_announcement_text, '');
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Administrator access required';
  end if;
  if length(v_text) > 500 then
    raise exception 'Announcement must be 500 characters or fewer';
  end if;
  if (v_telegram <> '' and v_telegram !~ '^https://') or
     (v_support <> '' and v_support !~ '^https://') then
    raise exception 'Links must use HTTPS';
  end if;
  insert into public.site_settings (
    id, announcement_enabled, announcement_text, telegram_url, support_url, updated_at
  ) values (
    1, coalesce(p_announcement_enabled, false), v_text, v_telegram, v_support, now()
  )
  on conflict (id) do update set
    announcement_enabled = excluded.announcement_enabled,
    announcement_text = excluded.announcement_text,
    telegram_url = excluded.telegram_url,
    support_url = excluded.support_url,
    updated_at = now();
  return true;
end;
$$;

revoke all on function public.admin_get_site_settings() from public;
revoke all on function public.admin_save_site_settings(boolean, text, text, text) from public;
grant execute on function public.admin_get_site_settings() to authenticated;
grant execute on function public.admin_save_site_settings(boolean, text, text, text) to authenticated;
