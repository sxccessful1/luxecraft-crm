-- Jobs added from a customer's profile are logged as already completed
-- (with the price paid). They count toward revenue but are not new leads.

alter table public.jobs
  add column logged_as_completed boolean not null default false;
