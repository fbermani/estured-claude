-- 0119: carreras escritas a mano en la preapertura, revisadas por el superadmin (DR84).
-- `typed_key` es el texto normalizado (sin tildes, minúsculas). `approved_name` null = se descartó y se sigue mostrando «Otra».
-- Solo service role: RLS sin policies y sin permisos para anon ni authenticated.

begin;

create table if not exists public.preapertura_careers (
  typed_key text primary key check (char_length(typed_key) between 1 and 160),
  approved_name text check (approved_name is null or char_length(approved_name) between 2 and 80),
  reviewed_at timestamptz not null default now(),
  reviewed_by uuid references public.users (id) on delete set null
);

alter table public.preapertura_careers enable row level security;
revoke all on table public.preapertura_careers from public, anon, authenticated;

commit;

-- Verificación (correr aparte; esperado: rls = true y 0 filas de permisos):
-- select relrowsecurity from pg_class where relname = 'preapertura_careers';
-- select grantee from information_schema.role_table_grants where table_name = 'preapertura_careers' and grantee in ('anon','authenticated');
