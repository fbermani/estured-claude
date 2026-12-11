"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { sendFamilyNudgesAction, sendProfileNudgesAction } from "@/app/admin/preapertura/actions";
import type { AdminActionState } from "@/app/admin/solicitudes-alta/actions";

const KINDS = {
  family: {
    action: sendFamilyNudgesAction,
    label: "Avisar a familiares sin respuesta",
    title: "Avisar a los familiares cuyo hijo/a no completó el registro",
    description:
      "Sale un mail real a cada familiar, con un botón para mandarle el link a su hijo/a por WhatsApp. Si dejó su WhatsApp y está la plantilla aprobada, también le llega por WhatsApp. Una sola vez por familiar. El link que ya tiene el hijo/a sigue funcionando. No se puede deshacer.",
  },
  profile: {
    action: sendProfileNudgesAction,
    label: "Avisar a estudiantes sin perfil",
    title: "Avisar a los estudiantes que no completaron su perfil",
    description:
      "Sale un mail real a cada estudiante sin perfil completo. Si dejó su WhatsApp (y, si es menor, su familiar lo autorizó) y está la plantilla aprobada, también le llega por WhatsApp. Una sola vez por estudiante. No se puede deshacer.",
  },
} as const;

/** Botón de aviso único del panel de preapertura (DR98): muestra cuántos quedan y pide confirmación. Sale de a 40 por clic. */
export function NudgeButton({ kind, count }: { kind: keyof typeof KINDS; count: number }) {
  const k = KINDS[kind];
  const [open, setOpen] = useState(false);
  const [state, action, isPending] = useActionState<AdminActionState, FormData>(k.action, { status: "idle" });
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" size="sm" variant="outline" disabled={isPending || count === 0} onClick={() => setOpen(true)}>
        {isPending ? "Enviando…" : `${k.label} (${count})`}
      </Button>
      {state.status !== "idle" && state.message && (
        <p role={state.status === "error" ? "alert" : "status"} className={`text-xs font-semibold ${state.status === "error" ? "text-red-700" : "text-ink-soft"}`}>
          {state.message}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title={k.title}
        description={k.description}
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
