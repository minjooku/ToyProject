-- Weekly Mounjaro dose records for the dose-tracking app.
-- This project also hosts Feedme, so this migration only adds its own table.

create table public.dose_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dose_date date not null,
  dose_mg numeric(3, 1) not null check (dose_mg in (2.5, 5, 7.5, 10, 12.5, 15)),
  site text not null check (
    site in ('arm_left', 'arm_right', 'abdomen_left', 'abdomen_right', 'thigh_left', 'thigh_right')
  ),
  created_at timestamptz not null default now(),
  constraint dose_records_one_per_day unique (user_id, dose_date)
);

comment on table public.dose_records is 'One weekly injection record per user per date.';

alter table public.dose_records enable row level security;

revoke all on table public.dose_records from anon;
grant select, insert, update, delete on table public.dose_records to authenticated;

create policy "dose_records_select_own" on public.dose_records
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "dose_records_insert_own" on public.dose_records
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "dose_records_update_own" on public.dose_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dose_records_delete_own" on public.dose_records
  for delete to authenticated
  using ((select auth.uid()) = user_id);
