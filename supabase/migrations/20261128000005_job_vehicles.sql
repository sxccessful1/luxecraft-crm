-- A job can cover more than one of the customer's vehicles.
-- Replaces jobs.vehicle_id with a link table. Existing picks are carried over.

create table public.job_vehicles (
  job_id      uuid not null references public.jobs (id) on delete cascade,
  vehicle_id  uuid not null references public.vehicles (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (job_id, vehicle_id)
);

create index job_vehicles_vehicle_id_idx on public.job_vehicles (vehicle_id);
create index job_vehicles_user_id_idx on public.job_vehicles (user_id);

-- Carry over vehicles already picked on jobs.
insert into public.job_vehicles (job_id, vehicle_id, user_id)
select id, vehicle_id, user_id from public.jobs where vehicle_id is not null;

-- Owner-only. A link is allowed only between your own job and one of that
-- same customer's vehicles.
alter table public.job_vehicles enable row level security;
alter table public.job_vehicles force row level security;
revoke all on public.job_vehicles from anon;
grant select, insert, delete on public.job_vehicles to authenticated;

create policy "job_vehicles_select_own" on public.job_vehicles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "job_vehicles_insert_own" on public.job_vehicles
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.jobs j
      join public.vehicles v on v.contact_id = j.contact_id
      -- Columns qualified with job_vehicles. so they can't be confused with jobs/vehicles columns.
      where j.id = job_vehicles.job_id
        and v.id = job_vehicles.vehicle_id
        and j.user_id = (select auth.uid())
        and v.user_id = (select auth.uid())
    )
  );
create policy "job_vehicles_delete_own" on public.job_vehicles
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Jobs policies mentioned vehicle_id; recreate them without it, then drop the column.
drop policy "jobs_insert_own" on public.jobs;
drop policy "jobs_update_own" on public.jobs;

create policy "jobs_insert_own" on public.jobs
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = contact_id and c.user_id = (select auth.uid()))
  );
create policy "jobs_update_own" on public.jobs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = contact_id and c.user_id = (select auth.uid()))
  );

drop index if exists public.jobs_vehicle_id_idx;
alter table public.jobs drop column vehicle_id;

-- Replace a job's vehicles in one step (runs as the logged-in user, so RLS applies).
create or replace function public.set_job_vehicles(p_job_id uuid, p_vehicle_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.job_vehicles
  where job_id = p_job_id
    and not (vehicle_id = any (coalesce(p_vehicle_ids, '{}'::uuid[])));

  insert into public.job_vehicles (job_id, vehicle_id)
  select p_job_id, v
  from unnest(coalesce(p_vehicle_ids, '{}'::uuid[])) as v
  on conflict do nothing;
end;
$$;

revoke all on function public.set_job_vehicles(uuid, uuid[]) from public, anon;
grant execute on function public.set_job_vehicles(uuid, uuid[]) to authenticated;
