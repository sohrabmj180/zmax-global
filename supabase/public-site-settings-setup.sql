-- ZMAX Global: public read-only access to the non-sensitive site settings.
-- Run once in Supabase SQL Editor after admin-settings-setup.sql.
-- This exposes only the announcement and public contact links, never admin controls.

create or replace function public.public_get_site_settings()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'announcement_enabled', announcement_enabled,
        'announcement_text', announcement_text,
        'telegram_url', telegram_url,
        'support_url', support_url
      )
      from public.site_settings
      where id = 1
    ),
    jsonb_build_object(
      'announcement_enabled', false,
      'announcement_text', '',
      'telegram_url', '',
      'support_url', ''
    )
  );
$$;

revoke all on function public.public_get_site_settings() from public;
grant execute on function public.public_get_site_settings() to anon, authenticated;
