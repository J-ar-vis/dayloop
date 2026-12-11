-- Phase 3 Admin Metrics, Profiles Backfill & RLS Security Migration
-- 1. Ensure public.profiles exists and has email, display_name, provider, created_at, last_seen_at
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  provider text not null default 'email',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists provider text not null default 'email';
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists last_seen_at timestamptz;

alter table public.profiles enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', pol.policyname);
  end loop;
end $$;

create policy profiles_select_own on public.profiles
  for select using ((select auth.uid()) = id);
create policy profiles_insert_own on public.profiles
  for insert with check ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 2. Trigger to automatically populate public.profiles on new auth.users signups
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_provider text;
  v_name text;
begin
  v_provider := coalesce(new.raw_app_meta_data->>'provider', 'email');
  v_name := nullif(
    trim(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')),
    ''
  );

  insert into public.profiles (id, email, display_name, provider, created_at, last_seen_at)
  values (
    new.id,
    new.email,
    v_name,
    v_provider,
    coalesce(new.created_at, now()),
    coalesce(new.last_sign_in_at, new.created_at, now())
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(public.profiles.display_name, excluded.display_name),
        provider = coalesce(nullif(excluded.provider, ''), public.profiles.provider);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

-- 3. Backfill all existing auth.users into public.profiles
insert into public.profiles (id, email, display_name, provider, created_at, last_seen_at)
select
  au.id,
  au.email,
  nullif(trim(coalesce(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name', '')), ''),
  coalesce(au.raw_app_meta_data->>'provider', 'email'),
  coalesce(au.created_at, now()),
  coalesce(au.last_sign_in_at, au.created_at, now())
from auth.users au
on conflict (id) do update
  set email = excluded.email,
      display_name = coalesce(public.profiles.display_name, excluded.display_name),
      provider = coalesce(nullif(excluded.provider, ''), public.profiles.provider),
      last_seen_at = coalesce(public.profiles.last_seen_at, excluded.last_seen_at);

-- 4. Protected admins allow-list table (populated manually via SQL Editor only)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on table public.admins from public, anon, authenticated;

-- 5. Safe boolean check for UI visibility (PostgreSQL still enforces admin check in RPCs)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 6. Throttled last_seen_at heartbeat (updates at most once per hour per user)
create or replace function public.touch_last_seen()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return;
  end if;

  insert into public.profiles (id, email, display_name, provider, created_at, last_seen_at)
  select
    au.id,
    au.email,
    nullif(trim(coalesce(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name', '')), ''),
    coalesce(au.raw_app_meta_data->>'provider', 'email'),
    coalesce(au.created_at, now()),
    now()
  from auth.users au
  where au.id = v_uid
  on conflict (id) do update
    set email = excluded.email,
        last_seen_at = now()
    where public.profiles.last_seen_at is null
       or public.profiles.last_seen_at < now() - interval '1 hour';
end;
$$;

revoke all on function public.touch_last_seen() from public, anon;
grant execute on function public.touch_last_seen() to authenticated;

-- 7. Aggregate admin metrics RPC (KPIs, 30d signup trend, DAU/WAU/MAU, providers, retention)
create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_total_signups bigint;
  v_dau bigint;
  v_wau bigint;
  v_mau bigint;
  v_new_7d bigint;
  v_returning_7d bigint;
  v_total_habits bigint;
  v_total_logs bigint;
  v_signups_by_day jsonb;
  v_providers jsonb;
begin
  if not exists (
    select 1 from public.admins where user_id = (select auth.uid())
  ) then
    raise exception 'Forbidden: admin access only';
  end if;

  select count(*) into v_total_signups from public.profiles;

  with activity as (
    select
      p.id,
      p.created_at,
      greatest(
        coalesce(p.last_seen_at, p.created_at),
        coalesce(max(hl.completed_at), p.created_at)
      ) as last_active_at
    from public.profiles p
    left join public.habit_logs hl on hl.user_id = p.id
    group by p.id, p.created_at, p.last_seen_at
  )
  select
    count(*) filter (where last_active_at >= now() - interval '1 day'),
    count(*) filter (where last_active_at >= now() - interval '7 days'),
    count(*) filter (where last_active_at >= now() - interval '30 days'),
    count(*) filter (where created_at >= now() - interval '7 days'),
    count(*) filter (
      where created_at < now() - interval '7 days'
        and last_active_at >= now() - interval '7 days'
    )
  into v_dau, v_wau, v_mau, v_new_7d, v_returning_7d
  from activity;

  select count(*) into v_total_habits from public.habits;
  select count(*) into v_total_logs from public.habit_logs;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', to_char(d::date, 'YYYY-MM-DD'),
        'signups', coalesce(c.cnt, 0)
      )
      order by d::date
    ),
    '[]'::jsonb
  )
  into v_signups_by_day
  from generate_series(
    (now() at time zone 'UTC')::date - 29,
    (now() at time zone 'UTC')::date,
    interval '1 day'
  ) as d
  left join (
    select (created_at at time zone 'UTC')::date as day, count(*)::bigint as cnt
    from public.profiles
    where created_at >= ((now() at time zone 'UTC')::date - 29)
    group by 1
  ) c on c.day = d::date;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'provider', provider,
        'count', cnt
      )
      order by cnt desc
    ),
    '[]'::jsonb
  )
  into v_providers
  from (
    select coalesce(nullif(provider, ''), 'email') as provider, count(*)::bigint as cnt
    from public.profiles
    group by 1
  ) p;

  return jsonb_build_object(
    'total_signups', v_total_signups,
    'dau', v_dau,
    'wau', v_wau,
    'mau', v_mau,
    'new_users_7d', v_new_7d,
    'returning_users_7d', v_returning_7d,
    'total_habits', v_total_habits,
    'total_logs', v_total_logs,
    'signups_by_day', v_signups_by_day,
    'providers', v_providers
  );
end;
$$;

revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- 8. Admin user directory RPC
create or replace function public.admin_users()
returns table (
  user_id uuid,
  email text,
  display_name text,
  provider text,
  signed_up_at timestamptz,
  last_seen_at timestamptz,
  last_habit_activity_at timestamptz,
  total_habits bigint,
  total_logs bigint,
  idle_days int
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not exists (
    select 1 from public.admins where public.admins.user_id = (select auth.uid())
  ) then
    raise exception 'Forbidden: admin access only';
  end if;

  return query
  select
    p.id as user_id,
    coalesce(p.email, '')::text as email,
    p.display_name,
    coalesce(nullif(p.provider, ''), 'email')::text as provider,
    p.created_at as signed_up_at,
    p.last_seen_at,
    max(hl.completed_at) as last_habit_activity_at,
    count(distinct h.id) as total_habits,
    count(distinct hl.id) as total_logs,
    greatest(
      0,
      floor(
        extract(
          epoch from (
            now() - greatest(
              coalesce(max(hl.completed_at), p.created_at),
              coalesce(p.last_seen_at, p.created_at)
            )
          )
        ) / 86400
      )::int
    ) as idle_days
  from public.profiles p
  left join public.habits h on h.user_id = p.id
  left join public.habit_logs hl on hl.user_id = p.id
  group by p.id, p.email, p.display_name, p.provider, p.created_at, p.last_seen_at
  order by idle_days desc, p.created_at desc;
end;
$$;

revoke all on function public.admin_users() from public, anon;
grant execute on function public.admin_users() to authenticated;

-- 9. Replace legacy email-hardcoded RPC so no stale email check remains in Postgres
drop function if exists public.get_developer_user_stats();
