"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { sendWhatsAppInviteAction } from "@/app/admin/preapertura/actions";
import type { AdminActionState } from "@/app/admin/solicitudes-alta/actions";

export function WhatsAppInviteButton({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, isPending] = useActionState<AdminActionState, FormData>(sendWhatsAppInviteAction, { status: "idle" });
  return (
    <>
      <Button type="button" size="sm" disabled={isPending} onClick={() => setOpen(true)}>
        {isPending ? "Enviando…" : `Enviar a ${count}`}
      </Button>
      {state.status === "error" && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {state.message}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title={`Enviar el mail a ${count} personas`}
        description="Sale un mail real a cada una. No se puede deshacer."
        confirmLabel="Enviar"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          startTransition(() => action(new FormData()));
        }}
      />
    </>
  );
}
