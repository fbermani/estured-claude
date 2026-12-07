"use client";

import { useState, useTransition } from "react";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cmd } from "@/components/admin/ui/tokens";
import { approveFeesAction } from "@/app/admin/payments/actions";

/** DR91: «Recibí $X: aprobar». Dos toques (botón y confirmación), sin escribir. La confirmación vale como «Verifiqué el pago» (DR8 (3)). */
export function QuickApproveButton({ feePaymentId, receiptFileId, amountLabel }: { feePaymentId: string; receiptFileId: string; amountLabel: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p role="status" className="text-sm font-medium" style={{ color: cmd.emerald }}>
        Pago aprobado y confirmado.
      </p>
    );
  }
  return (
    <div>
      <AdminButton type="button" variant="primary" disabled={pending} onClick={() => setConfirming(true)}>
        {pending ? "Aprobando…" : `Recibí ${amountLabel}: aprobar`}
      </AdminButton>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium" style={{ color: cmd.rose }}>
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirming}
        title={`¿Viste acreditados ${amountLabel}?`}
        description="Se confirma la reserva y se emite el comprobante. No se puede deshacer."
        confirmLabel="Sí, aprobar"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setError(null);
          startTransition(async () => {
            const response = await approveFeesAction([{ feePaymentId, receiptFileId }]);
            const result = response.results[0];
            if (result?.ok) setDone(true);
            else setError(result?.error ?? response.error ?? "No pudimos aprobar el pago.");
          });
        }}
      />
    </div>
  );
}
