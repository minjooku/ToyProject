-- Daily body condition records (docs/specs/body-condition-log/spec.md).
-- One row per user per date; every field is optional but a row must hold at least one.

create table public.body_condition_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  record_date date not null,
  weight_kg numeric(4, 1) check (weight_kg between 20 and 300),
  water_cups smallint check (water_cups between 1 and 40),
  gi_symptoms text[] not null default '{}' check (
    gi_symptoms <@ array['nausea', 'vomiting', 'diarrhea', 'constipation', 'decreased_appetite', 'abdominal_pain']
  ),
  site_reactions text[] not null default '{}' check (
    site_reactions <@ array['itching', 'swelling', 'redness', 'bruising', 'pain']
  ),
  created_at timestamptz not null default now(),
  constraint body_condition_records_one_per_day unique (user_id, record_date),
  constraint body_condition_records_not_empty check (
    weight_kg is not null
    or water_cups is not null
    or cardinality(gi_symptoms) > 0
    or cardinality(site_reactions) > 0
  )
);

comment on table public.body_condition_records is 'One daily body condition record per user per date.';

alter table public.body_condition_records enable row level security;

revoke all on table public.body_condition_records from anon;
grant select, insert, update, delete on table public.body_condition_records to authenticated;

create policy "body_condition_records_select_own" on public.body_condition_records
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "body_condition_records_insert_own" on public.body_condition_records
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "body_condition_records_update_own" on public.body_condition_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "body_condition_records_delete_own" on public.body_condition_records
  for delete to authenticated
  using ((select auth.uid()) = user_id);
