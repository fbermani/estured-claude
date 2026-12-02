-- EstuRed — Migración 0115: marcas anti-duplicado de los avisos «plazo de respuesta por vencer» (S7) y «propuesta de ajuste por vencer» (S17), 2026-12-02
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO en producción. En estured-dev la aplica el agente. ADITIVA e IDEMPOTENTE, no toca datos.
--
-- `response_expiry_alert_for`: plazo (`expires_at`) al que se refiere el aviso de 24 h a la residencia ya enviado (S7, DR81 (e)).
-- `offer_expiry_alert_for`: plazo de la propuesta de ajuste (`application_negotiation_proposals.expires_at`) al que se refiere el aviso de 24 h ya
-- enviado al estudiante y su familiar (S17, DR81 (g)). Si el plazo cambia, el aviso vuelve a salir.
-- Ninguna se concede a `anon` ni a `authenticated` (grants por columna desde 0081): quedan solo para service role. NO repetir un
-- `revoke select` de tabla.
--
-- REVERTIR:
--   alter table public.application_requests drop column if exists response_expiry_alert_for;
--   alter table public.application_requests drop column if exists offer_expiry_alert_for;

begin;

alter table public.application_requests add column if not exists response_expiry_alert_for timestamptz;
alter table public.application_requests add column if not exists offer_expiry_alert_for timestamptz;

comment on column public.application_requests.response_expiry_alert_for is
  'DR81 (e): plazo al que se refiere el aviso de 24 h de plazo de respuesta por vencer ya enviado a la residencia. Solo service role.';
comment on column public.application_requests.offer_expiry_alert_for is
  'DR81 (g): plazo al que se refiere el aviso de 24 h de propuesta de ajuste por vencer ya enviado al estudiante y su familiar. Solo service role.';

commit;
