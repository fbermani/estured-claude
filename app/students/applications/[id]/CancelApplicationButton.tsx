"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cancelApplicationAction } from "@/app/students/applications/[id]/cancelActions";

/** «Cancelar solicitud» con confirmación propia (nunca `confirm()`). La acción valida todo en el servidor. */
export function CancelApplicationButton({ applicationId }: { applicationId: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await cancelApplicationAction(applicationId);
      if (result.status === "error") {
        setError(result.message ?? "No pudimos cancelar la solicitud.");
      }
      setOpen(false);
    });
  }

  return (
    <div className="mt-4">
      <Button type="button" variant="outline" size="lg" className="w-full" disabled={pending} onClick={() => { setError(null); setOpen(true); }}>
        {pending ? "Cancelando…" : "Cancelar solicitud"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title="¿Cancelar esta solicitud?"
        description="La residencia deja de ver tu solicitud y no se puede deshacer. Si querés volver a pedir, vas a tener que enviar una nueva."
        confirmLabel="Sí, cancelar solicitud"
        cancelLabel="No, volver"
        tone="danger"
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      />
    </div>
  );
}
