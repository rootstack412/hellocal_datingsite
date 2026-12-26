-- =====================================================================
-- Hellocal waitlist. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
--
-- The page uses the public "anon" key, which anyone can see in the browser.
-- That's safe because of row-level security below: the public can ADD a row,
-- but can never read, change or delete the list. You see everything in the
-- dashboard (Table Editor -> waitlist).
-- =====================================================================

create table if not exists public.waitlist (
    id          bigint generated always as identity primary key,
    email       text        not null,
    zip         char(5)     not null,
    created_at  timestamptz not null default now(),

    -- Same rules as the page, enforced here too, so a bot posting straight to the API can't store junk.
    constraint waitlist_email_lower  check (email = lower(email)),
    constraint waitlist_email_length check (char_length(email) between 6 and 254),
    constraint waitlist_email_format check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
    constraint waitlist_zip_format   check (zip ~ '^[0-9]{5}$' and zip !~ '^000')
);

-- One row per email. A repeat signup fails with code 23505, which the page shows as "you're already on the list".
create unique index if not exists waitlist_email_unique on public.waitlist (email);

-- Lock it down: insert-only for the public.
alter table public.waitlist enable row level security;

drop policy if exists "anyone can join the waitlist" on public.waitlist;
create policy "anyone can join the waitlist"
    on public.waitlist
    for insert
    to anon
    with check (true);

-- No select, update or delete policies on purpose: with RLS on, those are denied for the public.

-- Self-serve unsubscribe (token column + unsubscribe function) lives in unsubscribe.sql. Run it after this file.

-- ---------------------------------------------------------------------
-- Handy queries (run in the SQL Editor; they use your admin access)
-- ---------------------------------------------------------------------
-- How many signups:
--   select count(*) from public.waitlist;
--
-- Where the demand is, by 3-digit zip area:
--   select left(zip, 3) as area, count(*) as signups
--   from public.waitlist group by 1 order by 2 desc;
--
-- Export for the launch email: Table Editor -> waitlist -> Export -> CSV.

-- Newer Supabase projects don't always let the public role use tables created in SQL. Insert only:
grant usage on schema public to anon;
grant insert on public.waitlist to anon;
