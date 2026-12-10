import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getResidenceMembership } from "@/lib/residences/access";
import { can } from "@/lib/residences/permissions";
import { ResidenceHero } from "@/components/residences/ResidenceHero";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { getCurrentExchangeRate } from "@/lib/exchange/rate";
import { adjustmentEveryLabel, formatAdjustmentMonth, parseRateCurrency, rateAdjustmentIndexLabel } from "@/lib/pricing/rateDisplay";
import { loadResidencePromotions } from "@/lib/residences/promotions";
import { isWithinWindow, todayIso } from "@/lib/applications/reservationMoney";
import { loadActiveVariants } from "@/lib/tarifas/variantsDb";
import { parseEnrollmentGrid, parseMinimumStayGrid } from "@/lib/tarifas/rules";
import { formatDateOnly } from "@/lib/dates/formatDateOnly";
import { TarifasClient, type TarifasData } from "@/app/residence/[residence_id]/tarifas/TarifasClient";

export const metadata: Metadata = { title: "Tarifas" };
export const dynamic = "force-dynamic";

const FIELD_LABEL: Record<string, string> = {
  monthly_price: "Tarifa del tipo",
  variant_price: "Precio de variante",
  variant_created: "Variante nueva",
  variant_removed: "Variante quitada",
  enrollment_by_month: "Matrícula por mes",
  minimum_stay_by_month: "Estadía mínima por mes",
  enrollment_fee: "Matrícula",
  deposit: "Depósito",
  adjustment_policy: "Ajuste de la tarifa",
  initial_payment: "Pago inicial",
  rate_adjustment_index: "Índice de ajuste",
};

/**
 * Módulo «Tarifas» (DR94, SPEC `design-proposals/tarifas`): precios y variantes, promociones, matrícula y estadía mínima según el mes
 * de ingreso, y el simulador «Probá un caso». Entra todo el equipo; edita el dueño o el staff con `profile.edit` (P8). Sin la migración
 * 0126 muestra «Muy pronto». Los cambios se publican al guardar (P6): las acciones validan y auditan en el servidor.
 */
export default async function ResidenceTarifasPage({ params }: { params: Promise<{ residence_id: string }> }) {
  const { residence_id: residenceId } = await params;
  const sessionUser = await getSessionUser();
  if (!sessionUser) notFound();
  const admin = getSupabaseAdmin();
  if (!admin) notFound();
  const membership = await getResidenceMembership(admin, sessionUser.id, residenceId);
  if (!membership) notFound();
  const canEdit = can(membership, "profile.edit");

  // `select("*")`: con la 0125 o la 0126 sin aplicar, la columna simplemente no viene (pedirla por nombre sería un error y un 404).
  const { data: residence, error: residenceError } = await admin.from("residences").select("*").eq("id", residenceId).maybeSingle();
  if (residenceError || !residence) notFound();
  const row = residence as Record<string, unknown>;
  const schemaReady = "enrollment_percent_by_month" in row && "minimum_stay_by_month" in row;

  const hero = (
    <ResidenceHero
      icon="sell"
      title="Tarifas"
      subtitle="Tus precios, promociones, matrícula y estadía mínima según el mes en que entra cada estudiante. Los cambios se publican al guardar."
    />
  );

  if (!schemaReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {hero}
        <EmptyState
          icon="sell"
          title="Muy pronto vas a poder usar Tarifas"
          description="Mientras tanto, tu tarifa por tipo de habitación se edita en Configuración."
        />
      </div>
    );
  }

  const currency = parseRateCurrency(row.rate_currency);
  const [rate, typesRes, roomsRes, promotionsRes, logsRes] = await Promise.all([
    getCurrentExchangeRate(),
    admin
      .from("room_types")
      .select("id, name, monthly_price_usd, monthly_price_ars, capacity_per_room")
      .eq("residence_id", residenceId)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    admin.from("rooms").select("room_type_id").eq("residence_id", residenceId).eq("is_active", true),
    loadResidencePromotions(admin, residenceId),
    admin
      .from("tariff_change_logs")
      .select("id, field_name, old_value, new_value, currency_code, variation_percent, alert_triggered, created_at, room_type_id")
      .eq("residence_id", residenceId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  const types = typesRes.data ?? [];
  const variants = await loadActiveVariants(admin, residenceId, { roomTypeIds: types.map((t) => t.id as string) });
  const roomsByType = new Map<string, number>();
  for (const r of roomsRes.data ?? []) roomsByType.set(r.room_type_id as string, (roomsByType.get(r.room_type_id as string) ?? 0) + 1);
  const native = (usd: unknown, ars: unknown) => (currency === "ARS" ? Number(ars) || 0 : Number(usd) || 0);
  const today = todayIso();
  const typeName = new Map(types.map((t) => [t.id as string, t.name as string]));

  const data: TarifasData = {
    residenceId,
    canEdit,
    currency,
    arsPerUsd: rate.arsPerUsd,
    roomTypes: types.map((t) => {
      const rooms = roomsByType.get(t.id as string) ?? 0;
      return {
        id: t.id as string,
        name: t.name as string,
        rooms,
        beds: rooms * (Number(t.capacity_per_room) || 1),
        price: native(t.monthly_price_usd, t.monthly_price_ars),
        variants: (variants.byType[t.id as string] ?? []).map((v) => ({
          id: v.id,
          label: v.label,
          price: currency === "ARS" ? Number(v.monthlyPriceArs) || 0 : v.monthlyPriceUsd,
        })),
      };
    }),
    promotionsReady: promotionsRes.schemaReady,
    promotions: promotionsRes.promotions.map((p) => ({
      id: p.id,
      label: p.label,
      discountPercent: p.discountPercent,
      roomTypeId: p.roomTypeId,
      roomTypeName: p.roomTypeId ? (typeName.get(p.roomTypeId) ?? null) : null,
      startsOn: p.startsOn,
      endsOn: p.endsOn,
      isActive: p.isActive,
      current: p.isActive && isWithinWindow({ startsOn: p.startsOn, endsOn: p.endsOn }, today),
    })),
    enrollment: {
      mode: (row.enrollment_fee_mode as "one_month" | "manual" | null) ?? null,
      fixedUsd: row.enrollment_fee_usd != null ? Number(row.enrollment_fee_usd) : null,
      hasDeposit: (row.deposit_usd != null && Number(row.deposit_usd) > 0) || row.deposit_mode != null,
      grid: parseEnrollmentGrid(row.enrollment_percent_by_month),
    },
    minimumStay: { general: row.minimum_stay_months != null ? Number(row.minimum_stay_months) : null, grid: parseMinimumStayGrid(row.minimum_stay_by_month) },
    today,
  };

  const currencyLine =
    currency === "ARS"
      ? (() => {
          const every = adjustmentEveryLabel(row.adjustment_policy as string | null);
          const next = formatAdjustmentMonth(row.rate_next_adjustment_on as string | null);
          return `Publicás en pesos.${every ? ` Ajusta por ${rateAdjustmentIndexLabel(row.rate_adjustment_index)} ${every}${next ? `, próximo ajuste: ${next}` : ""}.` : ""} Montos en múltiplos de $ 500.`;
        })()
      : "Publicás en dólares. El estudiante ve el equivalente en pesos con el dólar del día.";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {hero}
      <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-field bg-cream-2 px-4 py-3 text-sm text-ink-soft">
        <Icon name="payments" className="text-lg text-forest-700" aria-hidden />
        <span className="min-w-0 flex-1">{currencyLine}</span>
        <Link href={`/residence/${residenceId}/profile#perfil-habitaciones`} className="font-bold text-forest-700 underline underline-offset-2">
          Cambiar en Configuración
        </Link>
      </p>

      {types.length === 0 ? (
        <EmptyState
          icon="meeting_room"
          title="Todavía no cargaste tipos de habitación"
          description="Cargá tus tipos de habitación en Configuración y volvé para ajustar precios, matrícula y estadía mínima."
          action={
            canEdit ? (
              <Button href={`/residence/${residenceId}/profile#perfil-habitaciones`} variant="primary" size="sm">
                Cargar tipos de habitación
              </Button>
            ) : undefined
          }
        />
      ) : (
        <TarifasClient data={data} />
      )}

      <details className="mt-8 rounded-card border border-line bg-paper p-4">
        <summary className="cursor-pointer text-sm font-bold text-ink">Últimos cambios</summary>
        {(logsRes.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">Todavía no hay cambios registrados.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {(logsRes.data ?? []).map((l) => (
              <li key={l.id as string} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                <span className="min-w-0 text-ink">
                  <b>{FIELD_LABEL[l.field_name as string] ?? (l.field_name as string)}</b>
                  {l.room_type_id ? `, ${typeName.get(l.room_type_id as string) ?? "tipo quitado"}` : ""}
                  <span className="block text-xs tabular-nums text-ink-soft">
                    {(l.old_value as string | null) ?? "—"} → {(l.new_value as string | null) ?? "—"}
                    {l.variation_percent != null ? ` (${Number(l.variation_percent) > 0 ? "+" : ""}${String(l.variation_percent).replace(".", ",")} %)` : ""}
                    {l.alert_triggered ? ", lo revisa EstuRed" : ""}
                  </span>
                </span>
                <span className="text-xs text-ink-faint">{formatDateOnly(String(l.created_at).slice(0, 10))}</span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
