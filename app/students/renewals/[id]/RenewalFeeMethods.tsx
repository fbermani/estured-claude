import type { RenewalFeeMethodView } from "@/lib/renewals/loadRenewalPaymentView";
import { formatArs } from "@/lib/mock/exchange";

/**
 * Dónde pagar el fee EstuRed de la renovación (DR93 (d)): los medios con los que EstuRed cobra hoy, con sus datos (solo para el
 * estudiante de la oferta, `loadRenewalPaymentView`). Sin medios, deriva a Soporte.
 */
export function RenewalFeeMethods({ methods, amountArs }: { methods: RenewalFeeMethodView[]; amountArs: number | null }) {
  return (
    <div className="mt-6 rounded-field border border-line bg-paper p-4">
      <h2 className="text-sm font-bold text-ink">Dónde pagar el fee EstuRed</h2>
      {amountArs != null && amountArs > 0 && (
        <p className="mt-1 text-sm text-ink-soft">
          Monto: <span className="font-semibold tabular-nums text-ink">{formatArs(amountArs)}</span>
        </p>
      )}
      {methods.length === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">Escribinos a Soporte y te indicamos cómo pagar el fee.</p>
      ) : (
        <ul role="list" className="mt-3 list-none space-y-3 p-0">
          {methods.map((m) => (
            <li key={m.key}>
              <p className="text-sm font-semibold text-ink">{m.label}</p>
              <pre className="mt-1 whitespace-pre-wrap break-words rounded-field bg-cream-2 px-3 py-2 font-sans text-sm text-ink">{m.details}</pre>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-faint">Después de pagar, cargá el comprobante abajo.</p>
    </div>
  );
}
