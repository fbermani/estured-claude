-- EstuRed — Migración 0121: «Pedir comprobante» de la residencia al estudiante (DR88, 2026-12-06)
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO: aplicarla en producción antes de llevar DR88 a `main` (entra sola con scripts/build-bootstrap.mjs).
--    En estured-dev la aplica el agente. Es ADITIVA e IDEMPOTENTE y no toca datos. Necesita 0102 aplicada.
--
-- 1) `proof_requested_at`: momento del último «Pedir comprobante». Sirve de tope anti-spam (1 pedido cada 12 h, en código:
--    `lib/applications/requestPaymentProof.ts`, con un UPDATE condicional) y para que el estudiante vea que se lo pidieron.
--    Solo se usa con el pago en `student_reported_paid`; no se limpia al reabrir (un pago reabierto vuelve a `pending`).
-- 2) Ninguna columna se concede a `anon` ni a `authenticated`: `external_residence_payments` usa grants por columna (0081/0102) y una columna
--    nueva sin `grant select (col)` queda solo para service role, que es lo que se quiere (la leen los server actions). NO repetir un
--    `revoke select` de tabla ni agregar el grant: ninguna pantalla con sesión de usuario la lee directo.
--
-- REVERTIR:
--   alter table public.external_residence_payments drop column if exists proof_requested_at;

begin;

do $$
begin
  if to_regclass('public.external_residence_payments') is null then
    raise exception '0121: falta external_residence_payments (migración 0010)';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'external_residence_payments' and column_name = 'student_reported_paid_at'
  ) then
    raise exception '0121: falta 0102 (external_residence_payments.student_reported_paid_at)';
  end if;
end
$$;

alter table public.external_residence_payments add column if not exists proof_requested_at timestamptz;

comment on column public.external_residence_payments.proof_requested_at is
  'DR88: último «Pedir comprobante» de la residencia al estudiante. Tope de 1 pedido cada 12 h (en código). Solo service role.';

commit;

-- VERIFICACIONES POST-APLICACIÓN (SQL Editor, como postgres).
--
-- 1. Privilegio → esperado: false (columna interna, solo service role).
--   select has_column_privilege('authenticated', 'public.external_residence_payments', 'proof_requested_at', 'select') as debe_ser_false;
--
-- 2. Columna creada → esperado: 1 fila, is_nullable = YES.
--   select column_name, is_nullable from information_schema.columns
--   where table_schema = 'public' and table_name = 'external_residence_payments' and column_name = 'proof_requested_at';
