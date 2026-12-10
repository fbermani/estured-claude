-- EstuRed — Migración 0126: módulo «Tarifas» (DR94, 2026-12-09)
-- Aplicar en: Supabase Dashboard → SQL Editor → New query → pegar y Run (dev y producción, por separado).
-- ⚠ REQUIERE ACCIÓN DEL DUEÑO: aplicarla en producción antes de llevar DR94 a `main`. En estured-dev la aplica el agente.
--    Es ADITIVA e IDEMPOTENTE. Necesita 0060 (descuento de matrícula, promociones) y 0081 (grants por columna) aplicadas.
--
-- 1. `room_type_rate_variants`: variantes de tarifa dentro de un tipo (ej. «Cama de arriba» / «Cama de abajo»). Concepto de precio, no
--    de cama. RLS sin policies (solo service role, mismo patrón que `residence_promotions`); se revocan grants de anon/authenticated.
--    Quitar una variante = `is_active = false` (las solicitudes la referencian). Un tipo tiene 0 o entre 2 y 4 activas (lo valida el server).
-- 2. `residences.enrollment_percent_by_month smallint[12]`: % de la matrícula de lista según el mes de ingreso (ene..dic). Null = 100 %.
--    Reemplaza `enrollment_discount_percent`/`until` (DR18 t3), que NO se borran: con esta migración aplicada el código las ignora.
-- 3. `residences.minimum_stay_by_month smallint[12]`: estadía mínima según el mes de ingreso; null (o elemento null) = el mínimo general.
--    Que cada mes sea ≤ al general lo valida el server (no hay CHECK cruzado).
-- 4. `application_requests.rate_variant_id` + `rate_variant_label` (texto congelado). Grants por columna a authenticated (patrón 0081).
-- 5. `application_snapshots.minimum_stay_applied`: mínimo que rigió para la solicitud (supuesto DR94).
-- 6. `tariff_change_logs.field_name`: se suman 'variant_price', 'variant_created', 'variant_removed', 'enrollment_by_month',
--    'minimum_stay_by_month' a los 6 valores vigentes (0028 + 0041 + 0125).
-- 7. Datos: el descuento de matrícula vigente pasa a la grilla por mes (supuesto DR94): sin fecha de fin → todos los meses 100 − %;
--    con fecha de fin futura → los meses desde el actual hasta el de esa fecha (máx. 12) a 100 − %, el resto 100. Vencido: no se migra.
--    Solo donde la grilla está en null (idempotente).
--
-- REVERTIR (las columnas viejas del descuento quedan intactas, así que no hay pérdida de datos):
--   alter table public.tariff_change_logs drop constraint if exists tariff_change_logs_field_name_check;
--   alter table public.tariff_change_logs add constraint tariff_change_logs_field_name_check
--     check (field_name in ('monthly_price', 'enrollment_fee', 'deposit', 'adjustment_policy', 'initial_payment', 'rate_adjustment_index'));  -- solo si no hay filas con los valores nuevos
--   alter table public.application_snapshots drop column if exists minimum_stay_applied;
--   alter table public.application_requests drop column if exists rate_variant_label;
--   alter table public.application_requests drop column if exists rate_variant_id;
--   alter table public.residences drop column if exists minimum_stay_by_month;
--   alter table public.residences drop column if exists enrollment_percent_by_month;
--   drop table if exists public.room_type_rate_variants;

begin;

do $$
begin
  if to_regclass('public.residence_promotions') is null then
    raise exception '0126: falta residence_promotions (migración 0060)';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'residences' and column_name = 'enrollment_discount_percent'
  ) then
    raise exception '0126: falta residences.enrollment_discount_percent (migración 0060)';
  end if;
end
$$;

-- 1. Variantes de tarifa
create table if not exists public.room_type_rate_variants (
  id uuid primary key default gen_random_uuid(),
  residence_id uuid not null references public.residences(id) on delete cascade,
  room_type_id uuid not null references public.room_types(id) on delete cascade,
  label text not null check (char_length(label) between 2 and 40),
  monthly_price_usd numeric(10, 2) not null check (monthly_price_usd > 0),
  monthly_price_ars numeric(14, 2) check (monthly_price_ars is null or monthly_price_ars > 0),
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  created_by uuid references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists room_type_rate_variants_active_label_uq
  on public.room_type_rate_variants (room_type_id, lower(label)) where is_active;
create index if not exists room_type_rate_variants_type_idx
  on public.room_type_rate_variants (room_type_id) where is_active;

drop trigger if exists room_type_rate_variants_updated_at on public.room_type_rate_variants;
create trigger room_type_rate_variants_updated_at
  before update on public.room_type_rate_variants
  for each row execute function public.set_updated_at();

alter table public.room_type_rate_variants enable row level security;
revoke all on public.room_type_rate_variants from anon, authenticated;
comment on table public.room_type_rate_variants is
  'DR94: variantes de tarifa dentro de un tipo. RLS sin policies: solo service role. room_types.monthly_price_* = la variante más barata («desde»).';

-- 2 y 3. Grillas por mes de ingreso en residences (pública vía RLS 0003; los grants de tabla de 0081 cubren columnas nuevas, como 0122/0125)
alter table public.residences add column if not exists enrollment_percent_by_month smallint[];
alter table public.residences add column if not exists minimum_stay_by_month smallint[];

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.residences'::regclass and conname = 'residences_enrollment_percent_by_month_check'
  ) then
    alter table public.residences add constraint residences_enrollment_percent_by_month_check check (
      enrollment_percent_by_month is null or (
        array_ndims(enrollment_percent_by_month) = 1
        and cardinality(enrollment_percent_by_month) = 12
        and array_position(enrollment_percent_by_month, null) is null
        and 0 <= all (enrollment_percent_by_month)
        and 100 >= all (enrollment_percent_by_month)
      )
    );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.residences'::regclass and conname = 'residences_minimum_stay_by_month_check'
  ) then
    alter table public.residences add constraint residences_minimum_stay_by_month_check check (
      minimum_stay_by_month is null or (
        array_ndims(minimum_stay_by_month) = 1
        and cardinality(minimum_stay_by_month) = 12
        and 1 <= all (array_remove(minimum_stay_by_month, null))
        and 36 >= all (array_remove(minimum_stay_by_month, null))
      )
    );
  end if;
end
$$;

-- 4. Variante elegida en la solicitud
alter table public.application_requests
  add column if not exists rate_variant_id uuid references public.room_type_rate_variants(id) on delete set null;
alter table public.application_requests add column if not exists rate_variant_label text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.application_requests'::regclass and conname = 'application_requests_rate_variant_label_check'
  ) then
    alter table public.application_requests
      add constraint application_requests_rate_variant_label_check check (rate_variant_label is null or char_length(rate_variant_label) <= 40);
  end if;
end
$$;

grant select (rate_variant_id, rate_variant_label) on public.application_requests to authenticated;

-- 5. Mínimo aplicado en el snapshot
alter table public.application_snapshots add column if not exists minimum_stay_applied smallint;

-- 6. Auditoría de tarifas: los 6 valores vigentes + los 5 nuevos
alter table public.tariff_change_logs drop constraint if exists tariff_change_logs_field_name_check;
alter table public.tariff_change_logs add constraint tariff_change_logs_field_name_check
  check (field_name in (
    'monthly_price', 'enrollment_fee', 'deposit', 'adjustment_policy', 'initial_payment', 'rate_adjustment_index',
    'variant_price', 'variant_created', 'variant_removed', 'enrollment_by_month', 'minimum_stay_by_month'
  ));

-- 7. Descuento de matrícula vigente → grilla por mes de ingreso (solo donde la grilla está vacía)
update public.residences r
set enrollment_percent_by_month = (
  select array_agg(
    case
      when r.enrollment_discount_until is null then (100 - least(100, r.enrollment_discount_percent))::smallint
      when m in (
        select extract(month from gs)::int
        from generate_series(
          date_trunc('month', (now() at time zone 'America/Argentina/Buenos_Aires'))::date,
          least(
            date_trunc('month', r.enrollment_discount_until)::date,
            (date_trunc('month', (now() at time zone 'America/Argentina/Buenos_Aires')) + interval '11 months')::date
          ),
          interval '1 month'
        ) gs
      ) then (100 - least(100, r.enrollment_discount_percent))::smallint
      else 100::smallint
    end
    order by m
  )
  from generate_series(1, 12) m
)
where r.enrollment_percent_by_month is null
  and r.enrollment_fee_mode is not null
  and r.enrollment_discount_percent is not null
  and r.enrollment_discount_percent > 0
  and (
    r.enrollment_discount_until is null
    or r.enrollment_discount_until >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
  );

commit;

-- Verificación:
--   select count(*) from information_schema.columns where table_schema = 'public' and (
--     (table_name = 'residences' and column_name in ('enrollment_percent_by_month', 'minimum_stay_by_month'))
--     or (table_name = 'application_requests' and column_name in ('rate_variant_id', 'rate_variant_label'))
--     or (table_name = 'application_snapshots' and column_name = 'minimum_stay_applied'));   -- debe dar 5
--   select to_regclass('public.room_type_rate_variants');                                    -- no null
