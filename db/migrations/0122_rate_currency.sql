-- EstuRed — Migración 0122: moneda de la tarifa y próximo ajuste (DR89, 2026-12-06)
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO: aplicarla en producción antes de llevar DR89 a `main` (entra sola con scripts/build-bootstrap.mjs).
--    En estured-dev la aplica el agente. Es ADITIVA e IDEMPOTENTE: las residencias existentes quedan en USD. Necesita 0003 aplicada.
--
-- 1) `rate_currency`: moneda en que la residencia anuncia su tarifa ('USD' | 'ARS'). Es la fuente de verdad; la otra moneda se calcula
--    con el dólar blue del día (docs/03 §8.1). Default 'USD': nada cambia para las residencias actuales.
-- 2) `rate_next_adjustment_on`: fecha opcional del próximo ajuste por IPC (solo tiene sentido con 'ARS'). Si ya pasó, la UI avisa
--    «Ajuste vencido». La periodicidad sigue en `adjustment_policy` (0003).
-- 3) Sin grants nuevos: `residences` es pública (RLS 0003) y los grants de tabla de 0081 ya cubren las columnas nuevas.
--
-- REVERTIR:
--   alter table public.residences drop column if exists rate_next_adjustment_on;
--   alter table public.residences drop column if exists rate_currency;

begin;

do $$
begin
  if to_regclass('public.residences') is null then
    raise exception '0122: falta residences (migración 0003)';
  end if;
end
$$;

alter table public.residences
  add column if not exists rate_currency text not null default 'USD';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.residences'::regclass and conname = 'residences_rate_currency_check'
  ) then
    alter table public.residences
      add constraint residences_rate_currency_check check (rate_currency in ('USD', 'ARS'));
  end if;
end
$$;

alter table public.residences
  add column if not exists rate_next_adjustment_on date;

commit;
