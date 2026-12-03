import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { cmd } from "@/components/admin/ui/tokens";
import { isQualityAlert, QUALITY_SIGNALS_WINDOW_DAYS, type QualitySignals } from "@/lib/residences/qualitySignals";

/** Señales de calidad (DR80 (i), (i2)). Solo para pantallas del admin: nunca importar desde vistas de la residencia. */

/** Redondeo hacia abajo: nunca muestra 50 % cuando no llega al umbral. */
export const qualityCasesShare = (s: QualitySignals) => Math.floor((s.cases / s.contacts) * 100);

/** Dato a la vista y sin alerta (docs/00 DR80 (i)). */
export function QualitySignalsUnanswered({ count }: { count: number }) {
  return (
    <p className="text-xs tabular-nums" style={{ color: cmd.onSurfaceVariant }}>
      Solicitudes sin respuesta: <span className="font-bold">{count}</span>
    </p>
  );
}

export function QualitySignalsBreakdown({ signals }: { signals: QualitySignals }) {
  const rows = [
    ["Sin «Pago recibido»", signals.withoutPayment],
    ["Fee vencido o no pagado", signals.feeOverdue],
    ["Revocación", signals.revocations],
  ] as const;
  return (
    <>
      <dl className="mt-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-1">
            <dt style={{ color: cmd.onSurfaceVariant }}>{label}</dt>
            <dd className="font-bold tabular-nums" style={{ color: cmd.onSurface }}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-xs" style={{ color: cmd.outline }}>
        Una solicitud puede figurar en más de un tipo. En el total cuenta una vez.
      </p>
    </>
  );
}

/** Versión compacta para la lista: resumen a la vista, desglose al expandir. */
export function QualitySignalsCompact({ signals }: { signals: QualitySignals | undefined }) {
  if (!signals || signals.contacts === 0) {
    return (
      <>
        <span className="text-xs" style={{ color: cmd.outline }}>
          Sin contactos en {QUALITY_SIGNALS_WINDOW_DAYS} días
        </span>
        {!!signals?.unanswered && <QualitySignalsUnanswered count={signals.unanswered} />}
      </>
    );
  }
  return (
    <>
      <details className="max-w-64 text-sm">
        <summary className="min-h-11 cursor-pointer rounded-field py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
          <span className="font-bold tabular-nums" style={{ color: cmd.onSurface }}>
            {signals.cases} de {signals.contacts} · {qualityCasesShare(signals)} %
          </span>
          {isQualityAlert(signals) && (
            <span className="ml-2">
              <AdminBadge tone="amber">Para revisar</AdminBadge>
            </span>
          )}
        </summary>
        <QualitySignalsBreakdown signals={signals} />
      </details>
      {signals.unanswered > 0 && <QualitySignalsUnanswered count={signals.unanswered} />}
    </>
  );
}
