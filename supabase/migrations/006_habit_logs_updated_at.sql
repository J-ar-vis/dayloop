-- Phase 6: Add updated_at column and auto-touch trigger to habit_logs for last-write-wins sync
alter table public.habit_logs
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.touch_habit_log_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_habit_logs_updated_at on public.habit_logs;
create trigger trg_habit_logs_updated_at
  before insert or update on public.habit_logs
  for each row execute function public.touch_habit_log_updated_at();
