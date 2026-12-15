-- =============================================================================
-- FIRST ADMIN SETUP — run ONCE in Supabase Dashboard → SQL Editor
-- (This file is NOT a migration. It runs as the postgres role, which bypasses RLS.)
--
-- Before running:
--   1. Dashboard → Authentication → Users → "Add user" → "Create new user"
--      Enter the owner's email + a strong password, tick "Auto Confirm User".
--   2. Replace the email below with that exact email address.
-- =============================================================================

insert into public.admin_profiles (id, email, full_name, is_active)
select u.id, u.email, 'Owner', true
from auth.users u
where lower(u.email) = lower('muhammadziaullhaque00@gmail.com')          -- ← CHANGE THIS
on conflict (id) do update
  set is_active = true;

-- Verify (should return exactly one row):
select id, email, is_active from public.admin_profiles;

-- -----------------------------------------------------------------------------
-- Add another admin later (create the user in the dashboard first):
--
-- insert into public.admin_profiles (id, email, full_name)
-- select id, email, 'Staff name' from auth.users
-- where lower(email) = lower('staff@example.com');
--
-- Deactivate an admin without deleting their login:
-- update public.admin_profiles set is_active = false where lower(email) = lower('staff@example.com');
-- -----------------------------------------------------------------------------
