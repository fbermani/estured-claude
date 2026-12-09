-- EstuRed — Migración 0125: índice de ajuste de la tarifa en pesos (DR92, 2026-12-09)
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO: aplicarla en producción antes de llevar DR92 a `main`. En estured-dev la aplica el agente.
--    Es ADITIVA e IDEMPOTENTE. Necesita 0122 aplicada.
--
-- `rate_adjustment_index`: índice por el que la residencia ajusta su tarifa en pesos ('ipc' | 'icl'). Nullable: null = IPC (compatibilidad).
-- Solo tiene sentido con rate_currency = 'ARS'. La periodicidad sigue en `adjustment_policy` y el mes en `rate_next_adjustment_on`.
-- Sin grants nuevos: `residences` es pública (RLS 0003) y los grants de tabla de 0081 cubren las columnas nuevas (igual que 0122).
--
-- Auditoría: se agrega 'rate_adjustment_index' a los `field_name` permitidos de tariff_change_logs (como hizo 0041 con 'initial_payment').
--
-- REVERTIR:
--   alter table public.tariff_change_logs drop constraint if exists tariff_change_logs_field_name_check;
--   alter table public.tariff_change_logs add constraint tariff_change_logs_field_name_check
--     check (field_name in ('monthly_price', 'enrollment_fee', 'deposit', 'adjustment_policy', 'initial_payment'));  -- solo si no hay filas con el valor nuevo
--   alter table public.residences drop constraint if exists residences_rate_adjustment_index_check;
--   alter table public.residences drop column if exists rate_adjustment_index;

begin;

do $$
begin
  if to_regclass('public.residences') is null then
    raise exception '0125: falta residences (migración 0003)';
  end if;
end
$$;

alter table public.residences
  add column if not exists rate_adjustment_index text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.residences'::regclass and conname = 'residences_rate_adjustment_index_check'
  ) then
    alter table public.residences
      add constraint residences_rate_adjustment_index_check check (rate_adjustment_index is null or rate_adjustment_index in ('ipc', 'icl'));
  end if;
end
$$;

alter table public.tariff_change_logs drop constraint if exists tariff_change_logs_field_name_check;
alter table public.tariff_change_logs add constraint tariff_change_logs_field_name_check
  check (field_name in ('monthly_price', 'enrollment_fee', 'deposit', 'adjustment_policy', 'initial_payment', 'rate_adjustment_index'));

commit;
