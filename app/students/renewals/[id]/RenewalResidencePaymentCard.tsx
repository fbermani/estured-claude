"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { reportRenewalPaymentPaidAction, type RenewalFormState } from "@/app/students/renewals/actions";
import type { RenewalResidencePaymentView } from "@/lib/renewals/loadRenewalPaymentView";
import { COLLECTION_LIABILITY_NOTICE } from "@/lib/residences/offeredPaymentMethods";

const initialState: RenewalFormState = { status: "idle" };

/**
 * Pago de la renovación a la residencia (DR93 (d)): mismo medio de la reserva inicial, sus datos y «Ya pagué». Los datos de cobro
 * llegan del servidor solo para el estudiante de la oferta (`loadRenewalPaymentView`). La residencia confirma después «Pago recibido».
 */
export function RenewalResidencePaymentCard({ offerId, view }: { offerId: string; view: RenewalResidencePaymentView | null }) {
  const action = reportRenewalPaymentPaidAction.bind(null, offerId);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const reported = view?.stage === "reported" || state.status === "saved";

  return (
    <div className="mt-4 space-y-3 rounded-field border border-line bg-paper p-4">
      <h2 className="text-sm font-bold text-ink">Pago a la residencia</h2>
      {view?.instructions ? (
        <div>
          <p className="text-sm text-ink-soft">
            Pagá con el mismo medio de tu reserva{view.methodLabel ? `: ${view.methodLabel}` : ""}.
          </p>
          <pre className="mt-2 whitespace-pre-wrap break-words rounded-field bg-cream-2 px-3 py-2 font-sans text-sm text-ink">{view.instructions}</pre>
          <p className="mt-2 text-xs text-ink-faint">{COLLECTION_LIABILITY_NOTICE}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-soft">La residencia te va a escribir para coordinar el pago de la renovación.</p>
      )}
      <p className="text-xs text-ink-faint">Pagás directamente a la residencia el monto de la oferta. El fee EstuRed se paga después, acá mismo.</p>

      {reported ? (
        <p className="flex items-start gap-1.5 rounded-field bg-mint px-3 py-2 text-sm text-forest-700">
          <Icon name="check_circle" className="mt-0.5 shrink-0 text-base" />
          Avisaste que pagaste. La residencia tiene que confirmar que lo recibió; te avisamos cuando lo haga.
        </p>
      ) : view?.stage === "to_pay" ? (
        <form action={formAction}>
          {state.status === "error" && (
            <p role="alert" className="mb-3 rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
              {state.message}
            </p>
          )}
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Enviando…" : "Ya pagué"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
