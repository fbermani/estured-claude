"use client";

import { useMemo, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Input, Select } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatArs, formatUsd, roundArs, usdToArsRounded } from "@/lib/mock/exchange";
import { applyPromotion, pickActivePromotion } from "@/lib/applications/reservationMoney";
import {
  MONTH_NAMES,
  PRICE_ALERT_PERCENT,
  VARIANT_MAX,
  enrollmentSeasonSummary,
  formatPriceText,
  groupMonthRanges,
  minimumStayForStart,
  minimumStaySeasonSummary,
  monthRangeLabel,
  parsePriceText,
  variationPercent,
} from "@/lib/tarifas/rules";
import { MonthGrid, type MonthCell } from "@/app/residence/[residence_id]/tarifas/MonthGrid";
import { PromotionsManager, type PromotionItem } from "@/app/residence/[residence_id]/tarifas/PromotionsManager";
import { saveEnrollmentByMonth, saveMinimumStayByMonth, saveRoomTypeRates } from "@/app/residence/[residence_id]/tarifas/actions";

export type TarifasData = {
  residenceId: string;
  canEdit: boolean;
  currency: "USD" | "ARS";
  arsPerUsd: number;
  roomTypes: { id: string; name: string; rooms: number; beds: number; price: number; variants: { id: string; label: string; price: number }[] }[];
  promotionsReady: boolean;
  promotions: (PromotionItem & { roomTypeId: string | null })[];
  enrollment: { mode: "one_month" | "manual" | null; fixedUsd: number | null; hasDeposit: boolean; grid: number[] | null };
  minimumStay: { general: number | null; grid: (number | null)[] | null };
  today: string;
};

type VariantDraft = { key: string; id: string | null; label: string; price: string };
type TypeDraft = { id: string; price: string; variants: VariantDraft[] };

const TABS = [
  { id: "precios", label: "Precios y variantes" },
  { id: "promociones", label: "Promociones" },
  { id: "matricula", label: "Matrícula" },
  { id: "estadia", label: "Estadía mínima" },
] as const;
type TabId = (typeof TABS)[number]["id"];

let keySeq = 0;
const newKey = () => `n${++keySeq}`;

/**
 * Pantalla interactiva de «Tarifas» (DR94). El borrador vive acá (cambiar de pestaña lo conserva); cada pestaña guarda por su lado con
 * su server action, que valida todo de nuevo. «Probá un caso» usa el borrador sin guardar, para ver el efecto antes de publicar.
 */
export function TarifasClient({ data }: { data: TarifasData }) {
  const { currency, arsPerUsd, canEdit } = data;
  const readOnly = !canEdit;
  const [tab, setTab] = useState<TabId>("precios");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | { title: string; description: string; run: () => void }>(null);

  const fmt = (n: number) => (currency === "ARS" ? formatArs(n) : formatUsd(n));
  const approxOther = (n: number) => (currency === "ARS" ? `≈ ${formatUsd(Math.round(n / arsPerUsd))}` : `≈ ${formatArs(usdToArsRounded(n, arsPerUsd))}`);

  // ── Borradores ────────────────────────────────────────────────────────────
  const initialTypes = (): TypeDraft[] =>
    data.roomTypes.map((t) => ({
      id: t.id,
      price: formatPriceText(t.price),
      variants: t.variants.map((v) => ({ key: v.id, id: v.id, label: v.label, price: formatPriceText(v.price) })),
    }));
  const [types, setTypes] = useState<TypeDraft[]>(initialTypes);
  const [typeErrors, setTypeErrors] = useState<Record<string, string>>({});
  const [roundNote, setRoundNote] = useState<string | null>(null);
  const [enrollGrid, setEnrollGrid] = useState<number[]>(data.enrollment.grid ?? Array(12).fill(100));
  const [minGrid, setMinGrid] = useState<(number | null)[]>(data.minimumStay.grid ?? Array(12).fill(null));

  const savedEnroll = data.enrollment.grid ?? Array(12).fill(100);
  const savedMin = data.minimumStay.grid ?? Array(12).fill(null);
  const pricesDirty = JSON.stringify(types) !== JSON.stringify(initialTypes());
  const enrollDirty = enrollGrid.join() !== savedEnroll.join();
  const minDirty = minGrid.join() !== savedMin.join();
  const dirtyCount = Number(pricesDirty) + Number(enrollDirty) + Number(minDirty);

  // Cuando el servidor devuelve datos nuevos (guardado o cambio de otra persona), esa sección toma lo guardado con sus ids. Las demás
  // secciones conservan su borrador.
  const savedKeys = { types: JSON.stringify(data.roomTypes), enroll: savedEnroll.join(), min: savedMin.join() };
  const [synced, setSynced] = useState(savedKeys);
  if (synced.types !== savedKeys.types || synced.enroll !== savedKeys.enroll || synced.min !== savedKeys.min) {
    if (synced.types !== savedKeys.types) setTypes(initialTypes());
    if (synced.enroll !== savedKeys.enroll) setEnrollGrid(savedEnroll);
    if (synced.min !== savedKeys.min) setMinGrid(savedMin);
    setSynced(savedKeys);
  }

  const updateType = (id: string, fn: (t: TypeDraft) => TypeDraft) => setTypes((all) => all.map((t) => (t.id === id ? fn(t) : t)));
  const roundOnBlur = (raw: string, apply: (v: string) => void) => {
    const n = parsePriceText(raw);
    if (!(n > 0)) return;
    const r = currency === "ARS" ? roundArs(n) : n;
    if (formatPriceText(r) !== raw) apply(formatPriceText(r));
    if (r !== n) {
      setRoundNote(`Redondeamos ${formatArs(n)} a ${formatArs(r)}: los montos van en múltiplos de $ 500.`);
    }
  };

  // Opciones de habitación (tipo y variante) con su precio de lista del borrador: el simulador y los montos de la grilla.
  const roomOptions = useMemo(
    () =>
      data.roomTypes.flatMap((t) => {
        const d = types.find((x) => x.id === t.id);
        const vs = d && d.variants.length > 1 ? d.variants : [];
        return vs.length > 0
          ? vs.map((v) => ({ key: `${t.id}:${v.key}`, typeId: t.id, label: `${t.name}, ${v.label || "variante sin nombre"}`, price: parsePriceText(v.price) || 0 }))
          : [{ key: t.id, typeId: t.id, label: t.name, price: parsePriceText(d?.price ?? "") || t.price }];
      }),
    [types, data.roomTypes],
  );
  const [simKey, setSimKey] = useState<string>("");
  const sim = roomOptions.find((o) => o.key === simKey) ?? roomOptions[0];
  const [simMonth, setSimMonth] = useState<number>(Number(data.today.slice(5, 7)) - 1);
  const [simMonths, setSimMonths] = useState("6");

  const enrollmentListFor = (price: number) =>
    data.enrollment.mode === "one_month"
      ? price
      : data.enrollment.mode === "manual" && data.enrollment.fixedUsd
        ? currency === "ARS"
          ? usdToArsRounded(data.enrollment.fixedUsd, arsPerUsd)
          : data.enrollment.fixedUsd
        : 0;

  // ── Guardar ───────────────────────────────────────────────────────────────
  function run(action: () => Promise<{ status: string; message: string }>) {
    setConfirm(null);
    startTransition(async () => {
      try {
        const result = await action();
        setFeedback({ ok: result.status === "success", text: result.message });
      } catch {
        setFeedback({ ok: false, text: "No pudimos guardar los cambios. Revisá tu conexión y probá de nuevo. Lo que cargaste sigue acá." });
      }
    });
  }
  const FIXED_NOTE = "Se publican ahora y valen para las solicitudes nuevas. Las solicitudes ya enviadas conservan sus condiciones.";

  function askSavePrices() {
    const errors: Record<string, string> = {};
    const lines: string[] = [];
    let alert = false;
    for (const t of types) {
      const base = data.roomTypes.find((x) => x.id === t.id)!;
      if (t.variants.length > 1) {
        const labels = new Set<string>();
        for (const v of t.variants) {
          const label = v.label.trim().toLocaleLowerCase("es-AR");
          if (label.length < 2) errors[t.id] = "Poné un nombre para la variante.";
          else if (labels.has(label)) errors[t.id] = "Ya hay una variante con ese nombre.";
          else if (!(parsePriceText(v.price) > 0)) errors[t.id] = "El precio tiene que ser mayor a cero.";
          labels.add(label);
          const before = base.variants.find((b) => b.id === v.id);
          const pct = variationPercent(before?.price, parsePriceText(v.price));
          if (!before) lines.push(`${base.name}, ${v.label.trim()}: ${fmt(parsePriceText(v.price) || 0)} (nueva)`);
          else if (before.price !== parsePriceText(v.price) || before.label !== v.label.trim()) {
            lines.push(`${base.name}, ${v.label.trim()}: ${fmt(before.price)} → ${fmt(parsePriceText(v.price) || 0)}`);
            if (pct != null && Math.abs(pct) > PRICE_ALERT_PERCENT) alert = true;
          }
        }
        for (const b of base.variants) if (!t.variants.some((v) => v.id === b.id)) lines.push(`${base.name}: quitás ${b.label}`);
      } else {
        const price = parsePriceText(t.variants.length === 1 ? t.variants[0].price : t.price);
        if (!(price > 0)) errors[t.id] = "El precio tiene que ser mayor a cero.";
        if (price !== base.price || base.variants.length > 0) {
          lines.push(`${base.name}: ${fmt(base.price)} → ${fmt(price || 0)}${base.variants.length > 0 ? " (tarifa única)" : ""}`);
          const pct = variationPercent(base.price, price);
          if (pct != null && Math.abs(pct) > PRICE_ALERT_PERCENT) alert = true;
        }
      }
    }
    setTypeErrors(errors);
    if (Object.keys(errors).length > 0) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-rate-error]")?.focus());
      return;
    }
    if (lines.length === 0) {
      setFeedback({ ok: true, text: "No había cambios para guardar." });
      return;
    }
    setConfirm({
      title: "¿Guardás estos cambios?",
      description: `${lines.join(". ")}. ${alert ? `Un precio cambia más del ${PRICE_ALERT_PERCENT} %: se publica igual y EstuRed lo revisa después. ` : ""}${FIXED_NOTE}`,
      run: () =>
        run(() =>
          saveRoomTypeRates(
            data.residenceId,
            types.map((t) => ({
              roomTypeId: t.id,
              price: parsePriceText(t.price),
              variants: t.variants.map((v) => ({ id: v.id, label: v.label, price: parsePriceText(v.price) })),
            })),
          ),
        ),
    });
  }

  function askSaveGrid(kind: "enrollment" | "minimum") {
    const summary =
      kind === "enrollment"
        ? (enrollmentSeasonSummary(enrollGrid.every((v) => v === 100) ? null : enrollGrid) ?? "100 % todo el año")
        : (minimumStaySeasonSummary(general, minGrid) ?? "el mínimo general todo el año");
    setConfirm({
      title: kind === "enrollment" ? "¿Guardás la matrícula por mes?" : "¿Guardás la estadía mínima por mes?",
      description: `${kind === "enrollment" ? "Matrícula" : "Estadía mínima"}: ${summary}. ${FIXED_NOTE}`,
      run: () => run(() => (kind === "enrollment" ? saveEnrollmentByMonth(data.residenceId, enrollGrid) : saveMinimumStayByMonth(data.residenceId, minGrid))),
    });
  }

  const general = data.minimumStay.general;

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const last = TABS.length - 1;
    const next = e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  // ── Simulador ─────────────────────────────────────────────────────────────
  const simPromotion = sim
    ? pickActivePromotion(
        data.promotions.map((p) => ({ id: p.id, label: p.label, discountPercent: p.discountPercent, roomTypeId: p.roomTypeId, startsOn: p.startsOn, endsOn: p.endsOn, isActive: p.isActive })),
        sim.typeId,
        data.today,
      )
    : null;
  const simRent = sim ? applyPromotion(sim.price, simPromotion?.discountPercent) : 0;
  const simEnrollList = sim ? enrollmentListFor(sim.price) : 0;
  const simEnrollPct = enrollGrid[simMonth] ?? 100;
  const simEnroll = Math.round(simEnrollList * (simEnrollPct / 100));
  const simMin = minimumStayForStart(general, minGrid, `2027-${String(simMonth + 1).padStart(2, "0")}-01`);
  const simMonthsN = Number(simMonths) || 0;
  const simOk = simMin == null || simMonthsN >= simMin;
  const fromPrice = (typeId: string) => {
    // Una variante recién sumada, todavía sin precio, no cuenta para el «desde».
    const prices = roomOptions.filter((o) => o.typeId === typeId && o.price > 0).map((o) => o.price);
    return prices.length > 0 ? Math.min(...prices) : 0;
  };

  // ── Grillas ───────────────────────────────────────────────────────────────
  const refPrice = sim?.price ?? 0;
  const refEnroll = enrollmentListFor(refPrice);
  const enrollCells: MonthCell[] = enrollGrid.map((pct) => ({
    value: `${pct} %`,
    detail: pct === 0 ? "no paga" : refEnroll > 0 ? fmt(Math.round((refEnroll * pct) / 100)) : "",
    tone: pct === 0 ? "zero" : pct < 100 ? "reduced" : "base",
    bar: pct / 100,
  }));
  const minCells: MonthCell[] = minGrid.map((v) => {
    const own = v != null && general != null && v < general;
    const months = own ? v! : general ?? 0;
    return {
      value: `${months} ${months === 1 ? "mes" : "meses"}`,
      detail: own ? "propio" : "general",
      tone: own ? "reduced" : "base",
      bar: general ? months / general : 1,
    };
  });

  const tabPanelClass = "mt-4 flex flex-col gap-4";

  return (
    <div className="grid gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_320px] min-[1100px]:items-start">
      <div className="min-w-0">
        {readOnly && (
          <p role="note" className="mb-4 flex items-start gap-2 rounded-field bg-info-bg px-4 py-3 text-sm text-info-fg">
            <Icon name="visibility" className="mt-0.5 text-lg" aria-hidden />
            Podés ver las tarifas, pero cambiarlas requiere el permiso «Editar perfil, tarifas y condiciones».
          </p>
        )}
        <div role="tablist" aria-label="Secciones de Tarifas" className="flex gap-1 overflow-x-auto rounded-full bg-cream-2 p-1">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${tab === t.id ? "bg-paper text-ink shadow-card" : "text-ink-soft hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {!readOnly && dirtyCount > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-soft" role="status">
            <span>
              {dirtyCount} {dirtyCount === 1 ? "sección con cambios sin guardar" : "secciones con cambios sin guardar"}.
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setTypes(initialTypes());
                setEnrollGrid(savedEnroll);
                setMinGrid(savedMin);
                setTypeErrors({});
              }}
            >
              Descartar
            </Button>
          </p>
        )}
        {feedback && (
          <p
            role={feedback.ok ? "status" : "alert"}
            aria-live="polite"
            className={`mt-3 rounded-field px-4 py-3 text-sm font-semibold ${feedback.ok ? "bg-forest-tint text-forest-700" : "bg-danger-bg text-danger-fg"}`}
          >
            {feedback.text}
          </p>
        )}

        {/* Precios y variantes */}
        <div role="tabpanel" id="panel-precios" aria-labelledby="tab-precios" hidden={tab !== "precios"} className={tabPanelClass}>
          <p className="text-sm text-ink-soft">Una tarifa por tipo de habitación. Si dos camas del mismo tipo no valen lo mismo, sumá una variante.</p>
          {roundNote && <p className="rounded-field bg-cream-2 px-3 py-2 text-xs text-ink-soft">{roundNote}</p>}
          {data.roomTypes.map((base) => {
            const t = types.find((x) => x.id === base.id)!;
            const hasVariants = t.variants.length > 1;
            const err = typeErrors[base.id];
            return (
              <Card key={base.id} className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                  <h3 className="text-lg font-bold text-ink">{base.name}</h3>
                  <span className="text-xs text-ink-soft">
                    {base.rooms} {base.rooms === 1 ? "habitación" : "habitaciones"}, {base.beds} {base.beds === 1 ? "cama" : "camas"}
                  </span>
                </div>
                {!hasVariants ? (
                  <div className="mt-4 flex flex-wrap items-start gap-3">
                    <div className="min-w-[200px] flex-1">
                      <Input
                        label={`Tarifa por mes (${currency === "ARS" ? "$" : "USD"})`}
                        inputMode="decimal"
                        disabled={readOnly}
                        value={t.variants.length === 1 ? t.variants[0].price : t.price}
                        onChange={(e) => updateType(base.id, (d) => ({ ...d, price: e.target.value, variants: [] }))}
                        onBlur={(e) => roundOnBlur(e.target.value, (v) => updateType(base.id, (d) => ({ ...d, price: v })))}
                        aria-invalid={err ? true : undefined}
                      />
                      <PriceHint before={base.price} now={parsePriceText(t.price)} fmt={fmt} approx={approxOther} />
                    </div>
                    {!readOnly && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          updateType(base.id, (d) => ({
                            ...d,
                            variants: [
                              { key: newKey(), id: null, label: "Cama de abajo", price: d.price },
                              { key: newKey(), id: null, label: "Cama de arriba", price: "" },
                            ],
                          }))
                        }
                      >
                        <Icon name="add" aria-hidden /> Sumar variante
                      </Button>
                    )}
                  </div>
                ) : (
                  <ul className="mt-4 flex flex-col gap-3">
                    {t.variants.map((v) => {
                      const before = base.variants.find((b) => b.id === v.id);
                      return (
                        <li key={v.key} className="grid grid-cols-[minmax(0,1fr)_44px] items-start gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_44px]">
                          <Input
                            label="Nombre de la variante"
                            maxLength={40}
                            disabled={readOnly}
                            value={v.label}
                            onChange={(e) =>
                              updateType(base.id, (d) => ({ ...d, variants: d.variants.map((x) => (x.key === v.key ? { ...x, label: e.target.value } : x)) }))
                            }
                          />
                          <div className="col-start-1 sm:col-start-auto">
                            <Input
                              label={`Precio por mes (${currency === "ARS" ? "$" : "USD"})`}
                              inputMode="decimal"
                              disabled={readOnly}
                              value={v.price}
                              onChange={(e) =>
                                updateType(base.id, (d) => ({ ...d, variants: d.variants.map((x) => (x.key === v.key ? { ...x, price: e.target.value } : x)) }))
                              }
                              onBlur={(e) =>
                                roundOnBlur(e.target.value, (val) =>
                                  updateType(base.id, (d) => ({ ...d, variants: d.variants.map((x) => (x.key === v.key ? { ...x, price: val } : x)) })),
                                )
                              }
                            />
                            <PriceHint before={before?.price ?? null} now={parsePriceText(v.price)} fmt={fmt} approx={approxOther} />
                          </div>
                          {!readOnly && (
                            <button
                              type="button"
                              aria-label={`Quitar ${v.label || "variante"}`}
                              onClick={() =>
                                updateType(base.id, (d) => {
                                  const rest = d.variants.filter((x) => x.key !== v.key);
                                  // Con una sola, el tipo vuelve a tarifa única con ese precio.
                                  return rest.length === 1 ? { ...d, price: rest[0].price, variants: [] } : { ...d, variants: rest };
                                })
                              }
                              className="row-start-1 col-start-2 mt-2 flex size-11 items-center justify-center rounded-full text-ink-soft hover:bg-cream-2 hover:text-danger-fg focus-visible:outline-2 focus-visible:outline-forest sm:col-start-3"
                            >
                              <Icon name="delete" aria-hidden />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {err && (
                  <p role="alert" tabIndex={-1} data-rate-error className="mt-2 text-sm font-semibold text-danger-fg">
                    {err}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
                  <span>
                    En tu ficha: <b className="tabular-nums text-ink">{hasVariants ? `desde ${fmt(fromPrice(base.id) || 0)}` : fmt(parsePriceText(t.price) || 0)}</b> por mes.
                  </span>
                  {!readOnly && hasVariants && t.variants.length < VARIANT_MAX && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateType(base.id, (d) => ({ ...d, variants: [...d.variants, { key: newKey(), id: null, label: "", price: "" }] }))}
                    >
                      <Icon name="add" aria-hidden /> Sumar otra variante
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
          <p className="flex items-start gap-2 rounded-card bg-amber-soft-100 px-4 py-3 text-sm text-ink-soft">
            <Icon name="lightbulb" className="mt-0.5 text-lg text-ink" aria-hidden />
            <span>
              <b className="text-ink">¿Cuándo conviene una variante?</b> Cuando dentro de un tipo hay camas que valen distinto, por ejemplo cama de
              arriba y cama de abajo, o con balcón y sin balcón. Tu ficha muestra el «desde» con la más barata y el estudiante elige la suya al
              enviar su solicitud de reserva. Hasta {VARIANT_MAX} por tipo.
            </span>
          </p>
          {!readOnly && (
            <div>
              <Button type="button" onClick={askSavePrices} disabled={pending || !pricesDirty}>
                {pending ? "Guardando…" : "Guardar precios"}
              </Button>
            </div>
          )}
        </div>

        {/* Promociones */}
        <div role="tabpanel" id="panel-promociones" aria-labelledby="tab-promociones" hidden={tab !== "promociones"} className={tabPanelClass}>
          <Card className="p-5">
            <p className="text-sm text-ink-soft">
              Un descuento sobre la renta, con fecha de inicio y de fin. Rige por la fecha de envío de la solicitud, no se suman (gana la mayor),
              vale para todas las variantes del tipo y la matrícula se calcula con el precio de lista.
            </p>
            <PromotionsManager
              residenceId={data.residenceId}
              initialItems={data.promotions}
              roomTypes={data.roomTypes.map((t) => ({ id: t.id, name: t.name }))}
              schemaReady={data.promotionsReady}
              readOnly={readOnly}
            />
          </Card>
        </div>

        {/* Matrícula */}
        <div role="tabpanel" id="panel-matricula" aria-labelledby="tab-matricula" hidden={tab !== "matricula"} className={tabPanelClass}>
          {data.enrollment.mode === null ? (
            <EmptyState
              icon="badge"
              title="No cobrás matrícula"
              description={
                data.enrollment.hasDeposit
                  ? "Tu reserva pide depósito, y depósito y matrícula no van juntos. Si preferís cobrar matrícula, cambialo en Configuración."
                  : "Si querés cobrar matrícula, sumala en Configuración. Después podés ajustar cuánto paga cada estudiante según el mes en que entra."
              }
            />
          ) : (
            <Card className="p-5">
              <h2 className="text-lg font-bold text-ink">Matrícula según el mes de ingreso</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {data.enrollment.mode === "one_month"
                  ? "Tu matrícula: 1 mes de renta de la variante que elige el estudiante."
                  : `Tu matrícula: ${fmt(enrollmentListFor(0))}.`}{" "}
                <a href={`/residence/${data.residenceId}/profile#perfil-condiciones`} className="font-bold text-forest-700 underline underline-offset-2">
                  Cambiar en Configuración
                </a>
              </p>
              {!readOnly && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    { label: "Todo el año al 100 %", grid: Array(12).fill(100) },
                    { label: "Mayo a julio al 50 %", grid: [100, 100, 100, 100, 50, 50, 50, 100, 100, 100, 100, 100] },
                    { label: "Mayo a julio al 50 % y noviembre sin matrícula", grid: [100, 100, 100, 100, 50, 50, 50, 100, 100, 100, 0, 100] },
                  ].map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      aria-label={`Usar el modelo: ${m.label}`}
                      onClick={() => setEnrollGrid(m.grid)}
                      className="min-h-[44px] rounded-full border-[1.5px] border-line-2 bg-paper px-4 text-sm font-semibold text-ink hover:border-forest hover:bg-forest-tint"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <MonthGrid
                  cells={enrollCells}
                  ariaUnit="de la matrícula"
                  readOnly={readOnly}
                  options={[
                    { label: "100 %", value: 100 },
                    { label: "75 %", value: 75 },
                    { label: "50 %", value: 50 },
                    { label: "25 %", value: 25 },
                    { label: "Sin matrícula", value: 0 },
                  ]}
                  customLabel="Otro %"
                  customMax={100}
                  onApply={(months, value) => setEnrollGrid((g) => g.map((v, i) => (months.includes(i) ? (value ?? 100) : v)))}
                />
                {data.enrollment.mode === "one_month" && sim && <p className="mt-2 text-xs text-ink-faint">Montos para {sim.label}.</p>}
              </div>
              <h3 className="mt-5 text-base font-bold text-ink">Quién paga cuánto</h3>
              <ul className="mt-2 space-y-1 text-sm text-ink-soft">
                {groupMonthRanges(enrollGrid).map((r) => (
                  <li key={r.from} className="tabular-nums">
                    Entra en {monthRangeLabel(r.from, r.to)}:{" "}
                    {r.value === 0 ? "sin matrícula" : `${refEnroll > 0 ? `${fmt(Math.round((refEnroll * r.value) / 100))}, ` : ""}${r.value} % de la matrícula`}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-faint">
                Se calcula con el mes de ingreso de la solicitud y se repite todos los años, hasta que la cambies. En las renovaciones la matrícula va siempre al 100 %, una por año de estadía.
              </p>
              {!readOnly && (
                <div className="mt-4">
                  <Button type="button" onClick={() => askSaveGrid("enrollment")} disabled={pending || !enrollDirty}>
                    {pending ? "Guardando…" : "Guardar matrícula"}
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Estadía mínima */}
        <div role="tabpanel" id="panel-estadia" aria-labelledby="tab-estadia" hidden={tab !== "estadia"} className={tabPanelClass}>
          {general == null ? (
            <EmptyState
              icon="event_available"
              title="No pedís estadía mínima"
              description="Para pedir un mínimo distinto según el mes de ingreso, primero cargá una estadía mínima general en Configuración."
            />
          ) : (
            <Card className="p-5">
              <h2 className="text-lg font-bold text-ink">Estadía mínima según el mes de ingreso</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Tu mínimo general: {general} {general === 1 ? "mes" : "meses"}. Cambiarlo pasa por revisión de EstuRed.{" "}
                <a href={`/residence/${data.residenceId}/profile#perfil-condiciones`} className="font-bold text-forest-700 underline underline-offset-2">
                  Pedir el cambio
                </a>
              </p>
              <div className="mt-4">
                <MonthGrid
                  cells={minCells}
                  ariaUnit="de estadía mínima"
                  readOnly={readOnly || general <= 1}
                  options={[
                    ...Array.from({ length: Math.max(0, general - 1) }, (_, i) => ({ label: `${i + 1} ${i === 0 ? "mes" : "meses"}`, value: i + 1 })),
                    { label: `Usar el general (${general})`, value: null },
                  ]}
                  onApply={(months, value) => setMinGrid((g) => g.map((v, i) => (months.includes(i) ? value : v)))}
                />
              </div>
              <p className="mt-3 text-sm text-ink-soft">
                Ejemplo: si para septiembre pedís 3 meses, quien entra el 1 de septiembre puede quedarse hasta fin de noviembre y la cama queda
                libre desde diciembre.
              </p>
              <p className="mt-2 flex items-start gap-2 rounded-card bg-amber-soft-100 px-4 py-3 text-sm text-ink-soft">
                <Icon name="lightbulb" className="mt-0.5 text-lg text-ink" aria-hidden />
                Quien entra en septiembre u octubre suele buscar 2 o 3 meses. Un mínimo más corto para esos meses te ayuda a llenar camas que
                quedarían vacías hasta el próximo ciclo.
              </p>
              <p className="mt-2 text-xs text-ink-faint">Cada mes puede pedir lo mismo o menos que el general, nunca más. En las renovaciones no aplica.</p>
              {!readOnly && (
                <div className="mt-4">
                  <Button type="button" onClick={() => askSaveGrid("minimum")} disabled={pending || !minDirty}>
                    {pending ? "Guardando…" : "Guardar estadía mínima"}
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Probá un caso */}
      <aside aria-labelledby="sim-title" className="min-[1100px]:sticky min-[1100px]:top-6">
        <Card className="p-5">
          <h2 id="sim-title" className="text-lg font-bold text-ink">
            Probá un caso
          </h2>
          <p className="text-xs text-ink-soft">Lo que vería un estudiante con tus tarifas, incluso las que todavía no guardaste.</p>
          <div className="mt-3 flex flex-col gap-3">
            <Select label="Habitación" value={sim?.key ?? ""} onChange={(e) => setSimKey(e.target.value)}>
              {roomOptions.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">
              <Select label="Entra en" value={String(simMonth)} onChange={(e) => setSimMonth(Number(e.target.value))}>
                {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={i}>
                    {m.charAt(0).toUpperCase() + m.slice(1)}
                  </option>
                ))}
              </Select>
              <Input label="Meses" inputMode="numeric" value={simMonths} onChange={(e) => setSimMonths(e.target.value.replace(/\D/g, "").slice(0, 2))} />
            </div>
          </div>
          {sim && (
            <dl className="mt-4 divide-y divide-line text-sm">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-ink-soft">Renta por mes</dt>
                <dd className="text-right font-bold tabular-nums text-ink">
                  {fmt(simRent)}
                  {simPromotion && <span className="block text-xs font-normal text-forest-700">{simPromotion.label}: −{simPromotion.discountPercent} %</span>}
                  <span className="block text-xs font-normal text-ink-faint">{approxOther(simRent)}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-ink-soft">Matrícula</dt>
                <dd className="text-right font-bold tabular-nums text-ink">
                  {simEnrollList > 0 ? (simEnroll > 0 ? fmt(simEnroll) : "Sin matrícula") : "No cobrás"}
                  {simEnrollList > 0 && simEnrollPct < 100 && (
                    <span className="block text-xs font-normal text-ink-faint">
                      {simEnrollPct} % por entrar en {MONTH_NAMES[simMonth]}
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-ink-soft">Estadía mínima</dt>
                <dd className="text-right font-bold tabular-nums text-ink">
                  {simMin == null ? "Sin mínimo" : `${simMin} ${simMin === 1 ? "mes" : "meses"}`}
                  {simMin != null && <span className="block text-xs font-normal text-ink-faint">{simMin === general ? "general" : "propio del mes"}</span>}
                </dd>
              </div>
            </dl>
          )}
          {sim && simMonthsN > 0 && (
            <p
              className={`mt-3 flex items-start gap-2 rounded-field px-3 py-2 text-sm ${simOk ? "bg-forest-tint text-forest-700" : "bg-warning-bg text-warning-fg"}`}
            >
              <Icon name={simOk ? "check_circle" : "info"} className="mt-0.5 text-lg" aria-hidden />
              {simOk
                ? `Puede enviar su solicitud de reserva por ${simMonthsN} ${simMonthsN === 1 ? "mes" : "meses"}.`
                : `Con ${simMonthsN} ${simMonthsN === 1 ? "mes" : "meses"} no puede enviarla: para ${MONTH_NAMES[simMonth]} pedís ${simMin}.`}
            </p>
          )}
          {sim && (
            <div className="mt-3 rounded-field border border-line px-3 py-2">
              <p className="text-xs text-ink-faint">Así se ve en tu ficha</p>
              <p className="font-display text-xl font-bold tabular-nums text-ink">
                {roomOptions.filter((o) => o.typeId === sim.typeId).length > 1 ? "desde " : ""}
                {fmt(applyPromotion(fromPrice(sim.typeId), simPromotion?.discountPercent))} <small className="text-sm font-semibold text-ink-faint">/mes</small>
              </p>
            </div>
          )}
        </Card>
      </aside>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ""}
        description={confirm?.description}
        confirmLabel="Guardar y publicar"
        cancelLabel="Volver a revisar"
        onConfirm={() => confirm?.run()}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

/** «Antes $ 480.000, −4,2 %» si cambió; si no, el equivalente en la otra moneda. */
function PriceHint({ before, now, fmt, approx }: { before: number | null; now: number; fmt: (n: number) => string; approx: (n: number) => string }) {
  if (!(now > 0)) return null;
  const pct = variationPercent(before, now);
  if (before != null && pct != null && pct !== 0) {
    return (
      <p className="mt-1 text-xs tabular-nums text-ink-soft">
        Antes <span className="line-through">{fmt(before)}</span>{" "}
        <b className={Math.abs(pct) > PRICE_ALERT_PERCENT ? "text-danger-fg" : "text-orange-700"}>
          {pct > 0 ? "+" : "−"}
          {String(Math.abs(pct)).replace(".", ",")} %
        </b>
      </p>
    );
  }
  return <p className="mt-1 text-xs tabular-nums text-ink-faint">{approx(now)}</p>;
}
