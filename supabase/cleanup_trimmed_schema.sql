-- ============================================================================
-- cleanup_trimmed_schema.sql — drop everything the TRIMMED PAI no longer uses
-- ============================================================================
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> Run.
--
-- The app is now a single-player tradesperson money tool (quoting, invoicing,
-- tax, receipts). This removes the marketplace / messaging / reviews / portfolio
-- / verification / admin objects so your database matches the app.
--
-- KEEPS (still used): user_profiles, private_jobs, manual_income, expenses,
--   storage buckets job-photos / receipts / portfolio, handle_new_user,
--   delete_own_account.
--
-- IRREVERSIBLE — but to rebuild it all later, just re-run apply_all_migrations.sql.
-- Safe to run more than once (drop ... if exists).
-- ============================================================================

-- View first (depends on reviews)
drop view if exists public.customer_reliability_scores;

-- Messaging
drop table if exists public.messages cascade;
drop table if exists public.conversations cascade;

-- Reviews, disputes, portfolio
drop table if exists public.reviews cascade;
drop table if exists public.disputes cascade;
drop table if exists public.portfolio_projects cascade;

-- Marketplace. CASCADE also removes the FK on private_jobs.source_job_post_id
-- (the column itself stays — the app still writes it as null, harmlessly).
drop table if exists public.job_applications cascade;
drop table if exists public.job_posts cascade;

-- Admin
drop table if exists public.admins cascade;
drop function if exists public.is_admin();
drop function if exists public.touch_conversation();

-- Verification columns on user_profiles (feature removed)
alter table public.user_profiles
  drop column if exists verification_status,
  drop column if exists verification_docs,
  drop column if exists verification_submitted_at;

-- Marketplace-sorting columns on user_profiles (feature removed)
alter table public.user_profiles
  drop column if exists saved_trades,
  drop column if exists saved_postcode_areas;

-- verification-docs storage bucket (clear objects first, then bucket + policies)
delete from storage.objects where bucket_id = 'verification-docs';
delete from storage.buckets where id = 'verification-docs';
drop policy if exists "Verification docs: owner can upload" on storage.objects;
drop policy if exists "Verification docs: owner can read"   on storage.objects;
drop policy if exists "Verification docs: owner can delete" on storage.objects;

-- ── What's left (run to confirm) ────────────────────────────────────────────
select table_name from information_schema.tables
where table_schema = 'public' order by table_name;
-- Expect: expenses, manual_income, private_jobs, user_profiles
