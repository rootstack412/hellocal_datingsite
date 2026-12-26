-- =====================================================================
-- Self-serve unsubscribe. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run more than once.
--
-- Every signup gets a random, unguessable token. The welcome email links to
-- hellocal.app/unsubscribe.html?t=<token>, and that page calls unsubscribe(token),
-- which deletes just that row. The public still can't read or list anything:
-- without a token there's nothing to delete.
-- =====================================================================

alter table public.waitlist
    add column if not exists unsub_token uuid not null default gen_random_uuid();

create unique index if not exists waitlist_unsub_token_unique on public.waitlist (unsub_token);

-- Runs with the table owner's rights (security definer) so the public can delete
-- exactly one row, by token, without any delete permission on the table.
create or replace function public.unsubscribe(token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
    delete from public.waitlist where unsub_token = token;
    return found;   -- true = removed, false = already gone or a bad link
end;
$$;

revoke all on function public.unsubscribe(uuid) from public;
grant execute on function public.unsubscribe(uuid) to anon;
