-- Phase 5: User Timezone, Day Boundary & Streak Skip Preferences
alter table public.profiles
  add column if not exists timezone text not null default 'UTC',
  add column if not exists day_boundary_hour smallint not null default 0,
  add column if not exists skip_neutral_streaks boolean not null default true;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_day_boundary_hour_check'
  ) then
    alter table public.profiles
      add constraint profiles_day_boundary_hour_check
      check (day_boundary_hour >= 0 and day_boundary_hour <= 12);
  end if;
end $$;
