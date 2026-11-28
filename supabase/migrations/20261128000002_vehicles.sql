-- Step 2: vehicles. Each contact can have one or more vehicles.

create table public.vehicles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id  uuid not null references public.contacts (id) on delete cascade,
  year        smallint check (year between 1900 and 2100),
  make        text,
  model       text,
  color       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint vehicles_make_or_model check (coalesce(trim(make), '') <> '' or coalesce(trim(model), '') <> '')
);

create index vehicles_user_id_idx on public.vehicles (user_id);
create index vehicles_contact_id_idx on public.vehicles (contact_id);

create trigger vehicles_set_updated_at
before update on public.vehicles
for each row execute function public.set_updated_at();

-- Owner-only access. A vehicle can only be attached to one of your own contacts.
alter table public.vehicles enable row level security;
alter table public.vehicles force row level security;
revoke all on public.vehicles from anon;
grant select, insert, update, delete on public.vehicles to authenticated;

create policy "vehicles_select_own" on public.vehicles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "vehicles_insert_own" on public.vehicles
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = contact_id and c.user_id = (select auth.uid()))
  );
create policy "vehicles_update_own" on public.vehicles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = contact_id and c.user_id = (select auth.uid()))
  );
create policy "vehicles_delete_own" on public.vehicles
  for delete to authenticated using ((select auth.uid()) = user_id);
