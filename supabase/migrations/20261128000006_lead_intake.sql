-- Lead intake from Make (Meta lead forms).
-- Make posts to the app's /api/intake/meta route, which calls public.intake_lead().
-- The function only works with the shared intake secret. Only a SHA-256 hash of
-- that secret is stored here; the secret itself lives in Make (and in .env.local).

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- One row: whose CRM leads go into, and the hash of the intake secret.
create table private.intake_settings (
  id           smallint primary key default 1 check (id = 1),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  secret_hash  text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  updated_at   timestamptz not null default now()
);

-- Every Meta lead id seen, so a retry from Make never creates a duplicate.
create table private.intake_events (
  external_id  text primary key,
  contact_id   uuid references public.contacts (id) on delete set null,
  job_id       uuid references public.jobs (id) on delete set null,
  result       text not null,
  received_at  timestamptz not null default now()
);

revoke all on all tables in schema private from public, anon, authenticated;

create or replace function public.intake_lead(
  p_secret      text,
  p_external_id text,
  p_name        text,
  p_phone       text,
  p_email       text,
  p_address     text,
  p_service     text,
  p_notes       text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner      uuid;
  v_hash       text;
  v_contact    uuid;
  v_job        uuid;
  v_result     text;
  v_name       text := nullif(trim(coalesce(p_name, '')), '');
  v_phone      text := nullif(trim(coalesce(p_phone, '')), '');
  v_email      text := lower(nullif(trim(coalesce(p_email, '')), ''));
  v_ext        text := nullif(trim(coalesce(p_external_id, '')), '');
begin
  select owner_id, secret_hash into v_owner, v_hash from private.intake_settings where id = 1;
  if v_owner is null
     or p_secret is null
     or encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  if v_name is null and v_phone is null and v_email is null then
    raise exception 'empty lead' using errcode = '22023';
  end if;

  -- Same Meta lead sent twice (Make retry): do nothing.
  if v_ext is not null then
    select contact_id, job_id into v_contact, v_job from private.intake_events where external_id = v_ext;
    if found then
      return jsonb_build_object('result', 'duplicate', 'contact_id', v_contact, 'job_id', v_job);
    end if;
  end if;

  -- Existing customer? Match on phone, then email.
  select c.id into v_contact
  from public.contacts c
  where c.user_id = v_owner
    and ((v_phone is not null and c.phone = v_phone) or (v_email is not null and lower(c.email) = v_email))
  order by (v_phone is not null and c.phone = v_phone) desc, c.created_at
  limit 1;

  if v_contact is null then
    insert into public.contacts (user_id, name, phone, email, address, lead_source)
    values (v_owner, coalesce(v_name, 'Meta lead'), v_phone, v_email, nullif(trim(coalesce(p_address, '')), ''), 'meta')
    returning id into v_contact;
  end if;

  -- Already an open card for them? Add a note instead of a second card.
  select j.id into v_job
  from public.jobs j
  where j.contact_id = v_contact and j.stage in ('new_lead', 'contacted', 'quoted', 'booked')
  order by j.stage_changed_at desc
  limit 1;

  if v_job is not null then
    update public.jobs
    set notes = concat_ws(E'\n\n', notes, 'Sent another Meta form:' || E'\n' || coalesce(p_notes, ''))
    where id = v_job;
    v_result := 'added_note';
  else
    insert into public.jobs (user_id, contact_id, service, notes, stage)
    values (v_owner, v_contact, nullif(trim(coalesce(p_service, '')), ''), nullif(trim(coalesce(p_notes, '')), ''), 'new_lead')
    returning id into v_job;
    v_result := 'created';
  end if;

  if v_ext is not null then
    insert into private.intake_events (external_id, contact_id, job_id, result)
    values (v_ext, v_contact, v_job, v_result);
  end if;

  return jsonb_build_object('result', v_result, 'contact_id', v_contact, 'job_id', v_job);
end;
$$;

revoke all on function public.intake_lead(text, text, text, text, text, text, text, text) from public, authenticated;
grant execute on function public.intake_lead(text, text, text, text, text, text, text, text) to anon;
