-- 0113: panel de preapertura del superadmin (DR83, 2026-12-01).
-- Contadores diarios (visitas, fallos baratos, mails) y eventos de fallos/errores con datos para diagnosticar.
-- Marca de prueba en registros de estudiantes/familiares y en solicitudes de residencias.
-- Solo service role: RLS sin policies y sin permisos para anon ni authenticated.

begin;

-- Totales por día (zona Argentina, la calcula la app). `metric`: visit, uv, pv, submit, fail, email.
create table if not exists public.ops_daily_counters (
  day date not null,
  metric text not null check (char_length(metric) between 1 and 40),
  key text not null default '' check (char_length(key) <= 120),
  count integer not null default 0 check (count >= 0),
  primary key (day, metric, key)
);

alter table public.ops_daily_counters enable row level security;
revoke all on table public.ops_daily_counters from public, anon, authenticated;

-- Eventos con detalle. Sin contraseñas ni fechas de nacimiento; email enmascarado. Se borran a los 90 días (cron).
create table if not exists public.ops_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('failure', 'server_error', 'client_error', 'cron_run')),
  flow text not null check (char_length(flow) between 1 and 60),
  code text not null check (char_length(code) between 1 and 80),
  route text check (char_length(route) <= 200),
  user_id uuid references auth.users (id) on delete set null,
  email_masked text check (char_length(email_masked) <= 120),
  message text check (char_length(message) <= 2000),
  detail jsonb check (detail is null or (jsonb_typeof(detail) = 'object' and pg_column_size(detail) <= 8000)),
  commit_sha text check (char_length(commit_sha) <= 64),
  resolved_at timestamptz,
  resolved_by uuid references public.users (id) on delete set null
);

create index if not exists ops_events_created_idx on public.ops_events (created_at desc);
create index if not exists ops_events_kind_created_idx on public.ops_events (kind, created_at desc);

alter table public.ops_events enable row level security;
revoke all on table public.ops_events from public, anon, authenticated;

-- Marca de prueba (DR83 f): fuera de los contadores del panel.
alter table public.preapertura_estudiantes add column if not exists is_test boolean not null default false;
alter table public.residence_signup_requests add column if not exists is_test boolean not null default false;

-- Suma atómica a un contador. Solo service role.
create or replace function public.ops_increment_counter(p_day date, p_metric text, p_key text, p_by integer default 1)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_day is null or p_metric is null or length(p_metric) = 0 or length(p_metric) > 40
     or length(coalesce(p_key, '')) > 120 or p_by is null or p_by < 1 or p_by > 1000 then
    raise exception 'ops_increment_counter: parámetros inválidos' using errcode = '22023';
  end if;
  insert into public.ops_daily_counters (day, metric, key, count)
  values (p_day, p_metric, coalesce(p_key, ''), p_by)
  on conflict (day, metric, key) do update set count = public.ops_daily_counters.count + excluded.count;
end;
$$;

revoke all on function public.ops_increment_counter(date, text, text, integer) from public, anon, authenticated;
grant execute on function public.ops_increment_counter(date, text, text, integer) to service_role;

commit;

-- Verificación (correr aparte; esperado: 2 tablas con RLS, 2 columnas is_test, 0 permisos de anon/authenticated):
-- select relname, relrowsecurity from pg_class where relname in ('ops_daily_counters', 'ops_events');
-- select table_name, column_name from information_schema.columns where column_name = 'is_test' and table_schema = 'public';
-- select grantee, table_name, privilege_type from information_schema.role_table_grants
--  where table_name in ('ops_daily_counters', 'ops_events') and grantee in ('anon', 'authenticated');
