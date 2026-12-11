-- Phase 1 Performance Migration
-- Adds composite indexes, optimizes RLS policies to cache auth.uid() per statement,
-- and adds a fast daily log aggregation RPC.

-- 1. Composite indexes matching hot query filters
create index if not exists idx_habit_logs_user_date
  on public.habit_logs (user_id, log_date);

create index if not exists idx_habit_logs_habit_date
  on public.habit_logs (habit_id, log_date);

create index if not exists idx_habits_user_id
  on public.habits (user_id);

create index if not exists idx_habits_user_archived_time
  on public.habits (user_id, archived, start_time);

create index if not exists idx_categories_user_sort
  on public.categories (user_id, sort_order);

create index if not exists idx_reminders_user_active
  on public.reminders (user_id, active);

-- 2. Rewrite RLS policies using (select auth.uid()) so Postgres evaluates auth.uid() once per query
do $$
declare
  tbl text;
  pol record;
begin
  foreach tbl in array array[
    'categories',
    'subcategories',
    'habits',
    'habit_logs',
    'reminders',
    'push_subscriptions'
  ]
  loop
    if to_regclass('public.' || tbl) is not null then
      for pol in
        select policyname
        from pg_policies
        where schemaname = 'public' and tablename = tbl
      loop
        execute format('drop policy if exists %I on public.%I', pol.policyname, tbl);
      end loop;

      execute format(
        'create policy %I on public.%I for select using ((select auth.uid()) = user_id)',
        tbl || '_select_own',
        tbl
      );
      execute format(
        'create policy %I on public.%I for insert with check ((select auth.uid()) = user_id)',
        tbl || '_insert_own',
        tbl
      );
      execute format(
        'create policy %I on public.%I for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
        tbl || '_update_own',
        tbl
      );
      execute format(
        'create policy %I on public.%I for delete using ((select auth.uid()) = user_id)',
        tbl || '_delete_own',
        tbl
      );
    end if;
  end loop;

  if to_regclass('public.profiles') is not null then
    for pol in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = 'profiles'
    loop
      execute format('drop policy if exists %I on public.profiles', pol.policyname);
    end loop;

    create policy profiles_select_own on public.profiles
      for select using ((select auth.uid()) = id);
    create policy profiles_insert_own on public.profiles
      for insert with check ((select auth.uid()) = id);
    create policy profiles_update_own on public.profiles
      for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
  end if;
end $$;

-- 3. Server-side daily summary RPC using idx_habit_logs_user_date
create or replace function public.get_daily_log_summary(
  p_start date,
  p_end date
)
returns table (
  log_date date,
  completed_count bigint,
  skipped_count bigint,
  achieved_minutes bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    hl.log_date,
    count(*) filter (where hl.status = 'completed') as completed_count,
    count(*) filter (where hl.status = 'skipped') as skipped_count,
    coalesce(sum(hl.actual_minutes) filter (where hl.status = 'completed'), 0)::bigint as achieved_minutes
  from public.habit_logs hl
  where hl.user_id = (select auth.uid())
    and hl.log_date between p_start and p_end
  group by hl.log_date
  order by hl.log_date;
$$;

revoke all on function public.get_daily_log_summary(date, date) from public;
grant execute on function public.get_daily_log_summary(date, date) to authenticated;
