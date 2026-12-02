-- EstuRed — Migración 0114: marca anti-duplicado del aviso «contacto sin pago habilitado por vencer» (DR81 (f), S13), 2026-12-02
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO en producción. En estured-dev la aplica el agente. ADITIVA e IDEMPOTENTE, no toca datos.
--
-- `contact_expiry_alert_for`: plazo (`payment_deadline_at`, o `contact_established_at` + 48 h en filas viejas) al que se refiere el aviso
-- de 24 h ya enviado. Si el plazo cambia, el aviso vuelve a salir. La columna no se concede a `anon` ni a `authenticated`
-- (grants por columna desde 0081): queda solo para service role. NO repetir un `revoke select` de tabla.
--
-- REVERTIR:
--   alter table public.application_requests drop column if exists contact_expiry_alert_for;

begin;

alter table public.application_requests add column if not exists contact_expiry_alert_for timestamptz;

comment on column public.application_requests.contact_expiry_alert_for is
  'DR81 (f): plazo al que se refiere el aviso de 24 h de contacto sin pago habilitado ya enviado. Solo service role.';

commit;
