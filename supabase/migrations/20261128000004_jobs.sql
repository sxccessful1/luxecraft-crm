-- Step 3: jobs. Each job is one card on the pipeline board.

create table public.jobs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id        uuid not null references public.contacts (id) on delete cascade,
  vehicle_id        uuid references public.vehicles (id) on delete set null,
  service           text,
  stage             text not null default 'new_lead'
                    check (stage in ('new_lead', 'contacted', 'quoted', 'booked', 'completed', 'lost')),
  stage_before_lost text
                    check (stage_before_lost is null or stage_before_lost in ('new_lead', 'contacted', 'quoted', 'booked', 'completed')),
  quote_amount      numeric(10, 2) check (quote_amount is null or quote_amount >= 0),
  final_price       numeric(10, 2) check (final_price is null or final_price >= 0),
  scheduled_date    date,
  notes             text,
  stage_changed_at  timestamptz not null default now(),
  booked_at         timestamptz,
  completed_at      timestamptz,
  lost_at           timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index jobs_user_id_idx on public.jobs (user_id);
create index jobs_contact_id_idx on public.jobs (contact_id);
create index jobs_vehicle_id_idx on public.jobs (vehicle_id);
create index jobs_stage_idx on public.jobs (user_id, stage);
create index jobs_created_at_idx on public.jobs (user_id, created_at);

create trigger jobs_set_updated_at
before update on public.jobs
for each row execute function public.set_updated_at();

-- Owner-only access. A job can only point at your own contact, and its vehicle
-- (if any) must belong to that same contact.
alter table public.jobs enable row level security;
alter table public.jobs force row level security;
revoke all on public.jobs from anon;
grant select, insert, update, delete on public.jobs to authenticated;

create policy "jobs_select_own" on public.jobs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "jobs_insert_own" on public.jobs
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = contact_id and c.user_id = (select auth.uid()))
    and (vehicle_id is null or exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.contact_id = jobs.contact_id and v.user_id = (select auth.uid())
    ))
  );
create policy "jobs_update_own" on public.jobs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = contact_id and c.user_id = (select auth.uid()))
    and (vehicle_id is null or exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.contact_id = jobs.contact_id and v.user_id = (select auth.uid())
    ))
  );
create policy "jobs_delete_own" on public.jobs
  for delete to authenticated using ((select auth.uid()) = user_id);
