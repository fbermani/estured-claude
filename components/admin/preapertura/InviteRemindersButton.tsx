"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { sendInviteRemindersAction } from "@/app/admin/preapertura/actions";
import type { AdminActionState } from "@/app/admin/solicitudes-alta/actions";

export function InviteRemindersButton({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, isPending] = useActionState<AdminActionState, FormData>(sendInviteRemindersAction, { status: "idle" });
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => setOpen(true)}>
        {isPending ? "Enviando…" : `Recordar a invitaciones pendientes (${count})`}
      </Button>
      {state.status !== "idle" && state.message && (
        <p role={state.status === "error" ? "alert" : "status"} className={`text-xs font-semibold ${state.status === "error" ? "text-red-700" : "text-ink-soft"}`}>
          {state.message}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title="Enviar recordatorio a las invitaciones pendientes"
        description="Sale un mail real a cada hijo/a que todavía no completó su registro (máximo 2 por persona, con 48 h entre uno y otro). El link anterior deja de funcionar. No se puede deshacer."
        confirmLabel="Enviar"
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          startTransition(() => action(new FormData()));
        }}
      />
    </div>
  );
}
