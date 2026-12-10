"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { todayIso } from "@/lib/applications/reservationMoney";
import {
  leaveWaitlistAction,
  stayInWaitlistAction,
  activateFromWaitlistAction,
  type WaitlistActionState,
} from "@/app/students/waitlist/actions";

const initialState: WaitlistActionState = { status: "idle" };

export function WaitlistEntryCard({
  entryId,
  canActivate,
  showStay,
  isNotified = false,
  residenceSlug,
  defaultStartDate,
  defaultDuration = 6,
}: {
  entryId: string;
  /** El aviso trae «Enviar solicitud» con un tipo de habitación elegido (flujo `activateFromWaitlist`). */
  canActivate: boolean;
  showStay: boolean;
  /** DR41: la residencia avisó «hay lugar»: se muestran las tres opciones del aviso. */
  isNotified?: boolean;
  /** Entrada sin tipo elegido («Cualquier tipo»): «Enviar solicitud» lleva a la ficha, donde se elige el tipo. */
  residenceSlug?: string;
  /** Fecha de ingreso precargada (ISO), derivada del mes elegido. */
  defaultStartDate?: string;
  defaultDuration?: number;
}) {
  const [showActivateForm, setShowActivateForm] = useState(false);
  // Controlados: tras un error, React resetea el formulario y la fecha recién elegida no se tiene que perder.
  const [startDate, setStartDate] = useState(defaultStartDate ?? "");
  const [duration, setDuration] = useState(String(defaultDuration));

  const leaveAction = leaveWaitlistAction.bind(null, entryId);
  const [leaveState, leaveFormAction, leavePending] = useActionState(leaveAction, initialState);

  const stayAction = stayInWaitlistAction.bind(null, entryId);
  const [stayState, stayFormAction, stayPending] = useActionState(stayAction, initialState);

  const activateAction = activateFromWaitlistAction.bind(null, entryId);
  const [activateState, activateFormAction, activatePending] = useActionState(activateAction, initialState);

  return (
    <div className="mt-4 space-y-3">
      {showActivateForm ? (
        <form action={activateFormAction} className="flex flex-col gap-3 rounded-field border border-sand-200 p-4">
          <Input label="Fecha de ingreso deseada" name="desired_start_date" type="date" min={todayIso()} value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          <Input label="Duración (meses)" name="initial_duration_months" type="number" min={1} max={24} value={duration} onChange={(e) => setDuration(e.target.value)} required />
          <p className="text-xs text-ink-faint">Tu solicitud queda sujeta a confirmación de la residencia.</p>
          {activateState.status === "error" && (
            <p role="alert" className="text-sm font-medium text-danger-fg">
              {activateState.message}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={activatePending}>
              {activatePending ? "Enviando…" : "Confirmar solicitud"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setShowActivateForm(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canActivate && (
            <Button size="sm" onClick={() => setShowActivateForm(true)}>
              {isNotified ? "Enviar solicitud" : "Activar solicitud"}
            </Button>
          )}
          {isNotified && !canActivate && residenceSlug && (
            <Link
              href={`/residencias/${encodeURIComponent(residenceSlug)}?solicitar=1`}
              className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-bold text-white hover:bg-forest-700"
            >
              Enviar solicitud
            </Link>
          )}
          {showStay && (
            <form action={stayFormAction}>
              <Button type="submit" size="sm" variant="outline" disabled={stayPending}>
                {stayPending ? "Guardando…" : isNotified ? "Seguir esperando" : "Quedarme en lista"}
              </Button>
            </form>
          )}
          <form action={leaveFormAction}>
            <Button type="submit" size="sm" variant="outline" disabled={leavePending}>
              {leavePending ? "Saliendo…" : "Salir de la lista"}
            </Button>
          </form>
        </div>
      )}
      {leaveState.status === "error" && <p role="alert" className="text-xs font-medium text-danger-fg">{leaveState.message}</p>}
      {stayState.status === "error" && <p role="alert" className="text-xs font-medium text-danger-fg">{stayState.message}</p>}
    </div>
  );
}
