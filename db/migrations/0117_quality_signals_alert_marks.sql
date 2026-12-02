-- EstuRed — Migración 0117: marca anti-duplicado de la alerta de señales de calidad por residencia (Q8, DR81 (m)), 2026-12-02
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO en producción. En estured-dev la aplica el agente. ADITIVA e IDEMPOTENTE, no toca datos.
--
-- Una fila = «a los admins ya se les avisó que esta residencia cruzó el umbral de DR80 (i)» (3 casos y 50 % en 90 días). El job borra la fila
-- cuando la residencia deja de cumplir, así el próximo cruce vuelve a avisar. Una sola vez por cruce.
-- RLS activo SIN policies y sin grants a `anon` ni `authenticated`: solo service role (mismo criterio que `waitlist_signups`). NO agregar policies.
--
-- REVERTIR:
--   drop table if exists public.residence_quality_alert_marks;

begin;

create table if not exists public.residence_quality_alert_marks (
  residence_id uuid primary key references public.residences (id) on delete cascade,
  notified_at timestamptz not null default now()
);

alter table public.residence_quality_alert_marks enable row level security;
revoke all on public.residence_quality_alert_marks from anon, authenticated;

comment on table public.residence_quality_alert_marks is
  'DR81 (m), Q8: marca de que los admins ya fueron avisados del cruce de umbral de señales de calidad. Solo service role; sin policies a propósito.';

commit;
