-- =====================================================================
-- Optional age range on the waitlist (ranges, not birth dates). Hellocal is 18+.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run more than once.
-- =====================================================================

alter table public.waitlist add column if not exists age_range text;

alter table public.waitlist drop constraint if exists waitlist_age_range_values;
alter table public.waitlist add constraint waitlist_age_range_values
    check (age_range is null or age_range in ('18-24', '25-34', '35-44', '45-54', '55+'));
