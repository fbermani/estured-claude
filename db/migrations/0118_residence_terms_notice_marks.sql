-- EstuRed — Migración 0118: marca anti-duplicado del aviso de cambio de Condiciones para residencias (Q10, DR80 (n), DR81), 2026-12-03
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO en producción. En estured-dev la aplica el agente. ADITIVA e IDEMPOTENTE, no toca datos.
--
-- Una fila = «a este dueño ya se le entregó (o se le está entregando) el aviso de esta versión por este canal». El job reclama con INSERT
-- (la PK resuelve las corridas solapadas) y borra la fila si el envío falla, para reintentar solo ese canal.
-- RLS activo SIN policies y sin grants a `anon` ni `authenticated`: solo service role (mismo criterio que `waitlist_signups`). NO agregar policies.
--
-- REVERTIR:
--   drop table if exists public.residence_terms_notice_marks;

begin;

create table if not exists public.residence_terms_notice_marks (
  user_id uuid not null references public.users (id) on delete cascade,
  version text not null,
  channel text not null check (channel in ('app', 'mail')),
  claimed_at timestamptz not null default now(),
  primary key (user_id, version, channel)
);

alter table public.residence_terms_notice_marks enable row level security;
revoke all on public.residence_terms_notice_marks from anon, authenticated;

comment on table public.residence_terms_notice_marks is
  'Q10 (DR80 (n)): marca por dueño, versión y canal del aviso de cambio de condiciones. Solo service role; sin policies a propósito.';

commit;
