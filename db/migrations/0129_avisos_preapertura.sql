-- 0129: avisos de preapertura que dispara el superadmin (DR98).
--   (1) Segundo link válido por invitación familiar (`share_token_hash`): el aviso al familiar lleva un link propio para reenviarle
--       al hijo/a SIN invalidar el que ya recibió el hijo/a por mail (el recordatorio de 0127 rota `token_hash`).
--   (2) `preapertura_avisos`: marca única por persona, tipo y canal, para que ningún aviso salga dos veces.
-- Aditiva e idempotente. Solo service role (sin permisos para anon/authenticated).

begin;

alter table public.preapertura_invitaciones
  add column if not exists share_token_hash text;

create unique index if not exists preapertura_invitaciones_share_token_hash_key
  on public.preapertura_invitaciones (share_token_hash)
  where share_token_hash is not null;

create table if not exists public.preapertura_avisos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  kind text not null check (kind in ('familiar_invitacion_pendiente', 'estudiante_perfil_incompleto')),
  channel text not null check (channel in ('email', 'whatsapp')),
  sent_at timestamptz not null default now(),
  unique (user_id, kind, channel)
);

alter table public.preapertura_avisos enable row level security;
revoke all on public.preapertura_avisos from anon, authenticated;

commit;

-- Verificación (esperado: 2 filas):
-- select table_name, column_name from information_schema.columns
--  where (table_name = 'preapertura_invitaciones' and column_name = 'share_token_hash')
--     or (table_name = 'preapertura_avisos' and column_name = 'kind');
