-- ZMAX Global: grant administrator access to an existing Supabase account.
-- Run this in Supabase Dashboard -> SQL Editor after replacing the email below.
-- This writes the role to app_metadata (server-managed), NOT user_metadata.
-- Never put a service_role/secret key in the website.
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('REPLACE_WITH_ADMIN_EMAIL');

-- Verify that exactly the intended account has the role:
select id, email, raw_app_meta_data ->> 'role' as app_role
from auth.users
where lower(email) = lower('REPLACE_WITH_ADMIN_EMAIL');
