"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { attachPaymentProof, type ReportPaymentState } from "@/app/students/applications/[id]/payment/actions";

const initialState: ReportPaymentState = { status: "idle" };

/**
 * Adjuntar el comprobante después de «Ya pagué» (DR88 (f)). Lo ve quien avisó el pago mientras la residencia todavía no lo confirmó
 * y el pago no tiene comprobante. El servidor valida quién es, el estado y el archivo: esto es solo presentación.
 */
export function AttachProofForm({ applicationId, requested }: { applicationId: string; requested: boolean }) {
  const action = attachPaymentProof.bind(null, applicationId);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 space-y-3 rounded-field border border-line-2 bg-paper p-4">
      <div>
        <label htmlFor="late_proof_file" className="text-sm font-bold text-ink">
          {requested ? "La residencia te pidió el comprobante" : "Adjuntá tu comprobante"}
        </label>
        <p className="mt-1 text-xs text-ink-soft">Te recomendamos adjuntar siempre una prueba de pago. Así la residencia lo confirma más rápido.</p>
        <input
          id="late_proof_file"
          name="proof_file"
          type="file"
          required
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="mt-2 block w-full text-sm text-ink-soft file:mr-3 file:rounded-field file:border-0 file:bg-forest-tint file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-forest-700"
        />
        <p className="mt-1 text-xs text-muted">PDF, JPG, PNG o WebP, hasta 10 MB. Solo lo ve la residencia.</p>
      </div>
      {state.status === "error" && (
        <p role="alert" className="rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
          {state.message}
        </p>
      )}
      {state.status === "saved" && (
        <p role="status" className="rounded-field bg-success-bg px-4 py-3 text-sm font-medium text-success-fg">
          Listo, la residencia ya puede ver tu comprobante.
        </p>
      )}
      <Button type="submit" size="md" disabled={isPending} className="w-full sm:w-auto">
        {isPending ? "Enviando…" : "Enviar comprobante"}
      </Button>
    </form>
  );
}
