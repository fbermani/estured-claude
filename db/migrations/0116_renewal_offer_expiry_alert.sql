-- EstuRed — Migración 0116: marca anti-duplicado del aviso «oferta de renovación por vencer» (R4), 2026-12-02
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO en producción. En estured-dev la aplica el agente. ADITIVA e IDEMPOTENTE, no toca datos.
--
-- `expiry_alert_for`: plazo (`acceptance_deadline_at`) al que se refiere el aviso de 24 h ya enviado al estudiante, su familiar y la
-- residencia (R4, DR81 (j)). Si el plazo cambia, el aviso vuelve a salir.
-- No se concede a `anon` ni a `authenticated` (grants por columna desde 0081): queda solo para service role. NO repetir un
-- `revoke select` de tabla.
--
-- REVERTIR:
--   alter table public.renewal_offers drop column if exists expiry_alert_for;

begin;

alter table public.renewal_offers add column if not exists expiry_alert_for timestamptz;

comment on column public.renewal_offers.expiry_alert_for is
  'DR81 (j): plazo al que se refiere el aviso de 24 h de oferta de renovación por vencer ya enviado. Solo service role.';

commit;
