-- =====================================================================
-- Optional "I'm a / interested in" on the waitlist, to balance the launch by area.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run more than once.
-- Both are optional (null = didn't say). The allowed values match the form's dropdowns.
-- =====================================================================

alter table public.waitlist add column if not exists gender text;
alter table public.waitlist add column if not exists seeking text;

alter table public.waitlist drop constraint if exists waitlist_gender_values;
alter table public.waitlist add constraint waitlist_gender_values
    check (gender is null or gender in ('woman', 'man', 'nonbinary'));

alter table public.waitlist drop constraint if exists waitlist_seeking_values;
alter table public.waitlist add constraint waitlist_seeking_values
    check (seeking is null or seeking in ('women', 'men', 'everyone'));

-- Handy: who's looking for whom, by the first 3 digits of the zip (roughly a town or area).
-- select left(zip, 3) as area, gender, seeking, count(*)
-- from public.waitlist
-- group by 1, 2, 3
-- order by 1, 4 desc;
