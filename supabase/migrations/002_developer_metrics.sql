-- Developer-only RPC to monitor registered users, activity, and 5+/7+ day idle accounts.
-- Protected by explicit email check inside PostgreSQL (throws Forbidden for everyone else).
create or replace function public.get_developer_user_stats()
returns table (
  user_id uuid,
  email text,
  display_name text,
  signed_up_at timestamptz,
  last_sign_in_at timestamptz,
  last_habit_activity_at timestamptz,
  total_habits bigint,
  total_logs bigint,
  idle_days int
)
language plpgsql
security definer set search_path = public, auth
as $$
begin
  if lower(coalesce(auth.jwt()->>'email', '')) <> 'thakurkumarraju2000@gmail.com' then
    raise exception 'Forbidden: developer access only';
  end if;

  return query
  select
    au.id as user_id,
    au.email::text as email,
    p.display_name,
    au.created_at as signed_up_at,
    au.last_sign_in_at,
    max(hl.completed_at) as last_habit_activity_at,
    count(distinct h.id) as total_habits,
    count(distinct hl.id) as total_logs,
    greatest(
      0,
      floor(
        extract(
          epoch from (
            now() - greatest(
              coalesce(max(hl.completed_at), au.created_at),
              coalesce(au.last_sign_in_at, au.created_at)
            )
          )
        ) / 86400
      )::int
    ) as idle_days
  from auth.users au
  left join public.profiles p on p.id = au.id
  left join public.habits h on h.user_id = au.id
  left join public.habit_logs hl on hl.user_id = au.id
  group by au.id, au.email, p.display_name, au.created_at, au.last_sign_in_at
  order by idle_days desc, au.created_at desc;
end;
$$;

revoke all on function public.get_developer_user_stats() from public;
grant execute on function public.get_developer_user_stats() to authenticated;
