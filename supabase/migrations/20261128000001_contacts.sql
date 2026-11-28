-- Step 1: contacts table, locked down with Row Level Security.

-- Keeps updated_at current on every edit (shared by later tables).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.contacts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  phone       text,
  email       text,
  address     text,
  lead_source text not null default 'other'
              check (lead_source in ('meta', 'referral', 'google', 'other')),
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index contacts_user_id_idx on public.contacts (user_id);
create index contacts_created_at_idx on public.contacts (created_at);

create trigger contacts_set_updated_at
before update on public.contacts
for each row execute function public.set_updated_at();

-- Only the logged-in owner can see or change their rows. Logged-out visitors get nothing.
alter table public.contacts enable row level security;
alter table public.contacts force row level security;
revoke all on public.contacts from anon;
grant select, insert, update, delete on public.contacts to authenticated;

create policy "contacts_select_own" on public.contacts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "contacts_insert_own" on public.contacts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "contacts_update_own" on public.contacts
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "contacts_delete_own" on public.contacts
  for delete to authenticated using ((select auth.uid()) = user_id);
