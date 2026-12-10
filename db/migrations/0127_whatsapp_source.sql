-- 0127: (1) origen de cada conversación de WhatsApp (registro, fundadoras, web residencias, instagram);
--       (2) recordatorios de invitaciones familiares pendientes (cuándo y cuántos).
-- Se detecta en el primer mensaje entrante. Solo service role (la tabla ya no tiene permisos para anon/authenticated).

begin;

alter table public.whatsapp_conversations
  add column if not exists source text
  check (source is null or source in ('registro', 'fundadoras', 'web_residencias', 'instagram'));

alter table public.preapertura_invitaciones
  add column if not exists reminded_at timestamptz,
  add column if not exists reminder_count integer not null default 0 check (reminder_count >= 0);

commit;

-- Verificación (esperado: 1 fila):
-- select table_name, column_name from information_schema.columns where (table_name = 'whatsapp_conversations' and column_name = 'source') or (table_name = 'preapertura_invitaciones' and column_name in ('reminded_at','reminder_count'));
-- (esperado: 3 filas)
