"use client";

import { PermissionNote } from "@/components/residences/PermissionGate";
import { STAFF_PERMISSIONS, type ResidencePermission } from "@/lib/residences/permissions";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useActionState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Select, Textarea } from "@/components/ui/Input";
import { REJECTION_REASONS } from "@/lib/applications/types";
import { getVisibleStatus, type ReservationStatusInput } from "@/lib/applications/visibleStatus";
import { describePaymentDeadline } from "@/lib/applications/paymentDeadline";
import { Icon } from "@/components/ui/Icon";
import { RESIDENCE_PAYMENT_RECEIVED_LABEL } from "@/lib/legal/clauses";
import { isReportViewAwaitingConfirmation } from "@/lib/applications/paymentReportView";
import { formatArs, formatUsd } from "@/lib/mock/exchange";
import { COLLECTION_PATH_TITLES, studentCollectionPreview } from "@/lib/applications/reservationCollectionChoice";
import type { CollectionChoiceView } from "@/lib/applications/collectionChoiceView";
import { CollectionPaymentPanel } from "@/app/residence/[residence_id]/applications/[id]/CollectionPaymentPanel";
import { PaymentReportPanel } from "@/app/residence/[residence_id]/applications/[id]/PaymentReportPanel";
import { PAYMENT_CASE_FIELD_ID, PaymentSupportCaseForm } from "@/components/applications/PaymentSupportCaseForm";
import { openResidencePaymentCase } from "@/app/residence/[residence_id]/applications/[id]/payment/reportActions";
import {
  markUnderReview,
  establishContact,
  enableResidencePayment,
  rejectApplication,
  type ApplicationActionState,
} from "@/app/residence/[residence_id]/applications/actions";
import {
  markResidencePaymentReceived,
  type MarkReceivedState,
} from "@/app/residence/[residence_id]/applications/[id]/payment/actions";

/**
 * Qué puede hacer la persona que mira (DR11), resuelto en el servidor desde sus permisos en ESTA residencia. Es solo presentación:
 * lo apagado se muestra deshabilitado con una nota (no se oculta), pero el servidor valida cada acción por su cuenta.
 */
export type ApplicationAllowed = {
  reviewContact: boolean;
  reject: boolean;
  residencePayment: boolean;
};

/** Nota "Pedile al dueño el permiso: X" con el nombre de lo que falta (reutiliza `PermissionNote`). No renderiza nada si no falta nada. */
function PermissionHint({ missing }: { missing: ResidencePermission[] }) {
  if (missing.length === 0) return null;
  const labels = missing.map((key) => STAFF_PERMISSIONS.find((p) => p.key === key)?.label ?? key);
  return <PermissionNote text={`Pedile al dueño el permiso: ${labels.join(" / ")}.`} />;
}

const initialState: ApplicationActionState = { status: "idle" };
const initialPaymentState: MarkReceivedState = { status: "idle" };

const SUPPORT_LINK_CLASS =
  "font-semibold text-forest-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-60";

/** Botón de WhatsApp (enlace manual `wa.me`, sin API). Con un menor va al familiar vinculado. Secundario: la acción principal es habilitar o confirmar el pago. */
function WhatsappLink({ url, isMinor }: { url: string; isMinor: boolean }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-forest px-5 py-2.5 text-sm font-semibold text-forest-700 hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
    >
      {isMinor ? "Escribir al familiar por WhatsApp" : "Escribir por WhatsApp"} →
    </a>
  );
}

/** Resumen del cobro ya definido (sin datos de cobro: esos quedan congelados en el servidor). */
function ChosenCollectionSummary({ collection }: { collection: CollectionChoiceView }) {
  const chosen = collection.chosen;
  if (!chosen) return null;
  return (
    <div className="rounded-field bg-sand-100 px-4 py-3 text-sm text-ink-soft">
      <p className="font-bold text-ink">
        {COLLECTION_PATH_TITLES[chosen.mode]}
        {chosen.methodLabel ? `: ${chosen.methodLabel}` : ""}
      </p>
      {chosen.amountUsd !== null && (
        <p className="mt-0.5 tabular-nums">
          {formatUsd(chosen.amountUsd)}
          {chosen.amountArs !== null ? ` · ${formatArs(chosen.amountArs)}` : ""}
        </p>
      )}
      <p className="mt-0.5 text-xs">
        {chosen.mode === "enabled_methods"
          ? "Los datos de cobro quedaron fijados para esta solicitud."
          : studentCollectionPreview({ mode: "whatsapp_direct" }, collection.isMinor)}
      </p>
    </div>
  );
}

export function ApplicationActions({
  applicationId,
  residenceId,
  status,
  reservation,
  whatsappUrl,
  collection = null,
  agreedAmount = null,
  paymentDeadlineAt = null,
  allowed,
}: {
  applicationId: string;
  residenceId: string;
  status: string;
  reservation: ReservationStatusInput | null;
  whatsappUrl: string | null;
  /** DR63 (d): cómo se cobra la reserva de esta solicitud. `null` sin la migración 0102 (queda el flujo anterior). */
  collection?: CollectionChoiceView | null;
  /** DR70 (a): monto acordado de la reserva. Se muestra sin editar en «Pago recibido»; sin monto no se ofrece confirmar. */
  agreedAmount?: { usd: number; ars: number } | null;
  /** `application_requests.payment_deadline_at`: plazo de 48 h de `contact_established` (H06). */
  paymentDeadlineAt?: string | null;
  /** DR11: permisos de quien mira. Solo presentación: el servidor rechaza lo que no esté permitido. */
  allowed: ApplicationAllowed;
}) {
  const [isPending, startTransition] = useTransition();
  const [simpleError, setSimpleError] = useState<string | null>(null);
  const [showRejectForm, setShowRejectForm] = useState(false);

  const rejectAction = rejectApplication.bind(null, applicationId);
  const [rejectState, rejectFormAction, isRejectPending] = useActionState(rejectAction, initialState);

  const markReceivedAction = markResidencePaymentReceived.bind(null, applicationId);
  const [paymentState, paymentFormAction, isPaymentPending] = useActionState(
    markReceivedAction,
    initialPaymentState,
  );
  const [caseFormOpen, setCaseFormOpen] = useState(false);

  /** DR73: despliega el caso de pago de ESTA solicitud (el que frena el plazo) y lleva el foco a su campo. */
  function openPaymentCaseForm() {
    flushSync(() => setCaseFormOpen(true));
    const field = document.getElementById(PAYMENT_CASE_FIELD_ID);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  }

  function runSimpleAction(action: () => Promise<ApplicationActionState>) {
    setSimpleError(null);
    startTransition(async () => {
      const result = await action();
      if (result.status === "error") setSimpleError(result.message ?? "Ocurrió un error.");
    });
  }

  // Mismo formulario de rechazo para «Nueva», «En revisión» y «Contacto establecido» (DR87 (g)).
  const rejectFormNode =
    showRejectForm && allowed.reject ? (
      <form action={rejectFormAction} className="rounded-card border border-sand-200 bg-sand-50 p-4">
        <Select label="Motivo de rechazo" id="reject-reason" name="reason_code" required defaultValue="">
          <option value="" disabled>
            Elegí una opción
          </option>
          {REJECTION_REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>
        <Textarea
          label="Detalle (obligatorio si elegís «Otro motivo»)"
          id="reject-text"
          name="reason_text"
          rows={2}
          className="mt-3"
        />
        {rejectState.status === "error" && (
          <p role="alert" className="mt-3 rounded-field bg-danger-bg px-4 py-2 text-sm font-medium text-danger-fg">
            {rejectState.message}
          </p>
        )}
        <Button
          type="submit"
          variant="outline"
          disabled={isRejectPending}
          className="mt-3 border-danger-fg text-danger-fg hover:bg-danger-bg"
        >
          {isRejectPending ? "Rechazando…" : "Confirmar rechazo"}
        </Button>
      </form>
    ) : null;

  // H24: "cerrada" sale del helper de estado visible (cubre también vencida por falta de pago, cancelada
  // por la residencia, cerrada por otra reserva, etc.), no de una lista a mano.
  const visibleStatus = getVisibleStatus({ applicationStatus: status, reservation, viewer: "residence", paymentReported: collection?.report ? isReportViewAwaitingConfirmation(collection.report) : false });
  if (visibleStatus.isClosed && visibleStatus.source === "application") {
    return (
      <p className="text-sm text-ink-faint">
        Esta solicitud ya está cerrada: {visibleStatus.label.charAt(0).toLowerCase()}
        {visibleStatus.label.slice(1)}.
      </p>
    );
  }

  if (status === "paused_due_to_other_active_request") {
    return (
      <p className="text-sm text-ink-faint">
        Esta solicitud está pausada porque el estudiante avanzó con otra residencia. No hace falta que hagas nada: si esa
        otra solicitud se cancela o vence, esta vuelve a aparecer como nueva.
      </p>
    );
  }

  if (status === "queued_for_place") {
    return (
      <p className="text-sm text-ink-faint">
        Esta solicitud está en cola: ya tenés 3 solicitudes visibles para este tipo de habitación. Se
        vuelve visible automáticamente cuando cierres o rechaces alguna de las otras.
      </p>
    );
  }

  // legacy DR87: solo filas previas. Ya no se envían propuestas de ajuste; esta rama cubre las que quedaron pendientes.
  if (status === "offer_pending_student_acceptance") {
    return (
      <p className="text-sm font-medium text-warning-fg">
        Esperando respuesta del estudiante a tu propuesta de ajuste.
      </p>
    );
  }

  if (status === "contact_established") {
    const contactDeadline = describePaymentDeadline(paymentDeadlineAt);
    return (
      <div className="space-y-4">
        {simpleError && (
          <p role="alert" className="rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
            {simpleError}
          </p>
        )}
        <p className="text-sm font-medium text-success-fg">Ya estableciste contacto con esta solicitud.</p>
        {contactDeadline && (
          <p
            className={`flex items-start gap-2 rounded-field px-4 py-3 text-sm ${
              contactDeadline.urgent ? "bg-danger-bg text-danger-fg" : "bg-sand-100 text-ink-soft"
            }`}
          >
            <Icon name="schedule" className="mt-0.5 text-base" />
            <span>
              <span className="font-bold">
                {contactDeadline.relative} ({contactDeadline.absolute})
              </span>
              . Si antes no habilitás el pago ni rechazás, la solicitud vence y se cierra.
            </span>
          </p>
        )}
        {collection && <CollectionPaymentPanel applicationId={applicationId} collection={collection} canAct={allowed.residencePayment} mode="enable" />}
        <div className="flex flex-wrap gap-3">
          {whatsappUrl && <WhatsappLink url={whatsappUrl} isMinor={collection?.isMinor ?? false} />}
          {!collection && (
            <Button
              variant="outline"
              disabled={isPending || !allowed.residencePayment}
              onClick={() => runSimpleAction(() => enableResidencePayment(applicationId))}
            >
              Habilitar pago
            </Button>
          )}
          <Button variant="outline" disabled={isPending || !allowed.reject} onClick={() => setShowRejectForm((v) => !v)}>
            Rechazar
          </Button>
        </div>
        <PermissionHint
          missing={[...(allowed.residencePayment ? [] : ["payments.residence" as const]), ...(allowed.reject ? [] : ["applications.reject" as const])]}
        />
        {rejectFormNode}
      </div>
    );
  }

  if (status === "residence_payment_pending") {
    const received = collection?.received ?? null;
    const awaitingConfirmation = collection?.report ? isReportViewAwaitingConfirmation(collection.report) : false;
    const supportLink = collection?.paymentCaseOpen ? null : collection ? (
      <button type="button" onClick={openPaymentCaseForm} className={SUPPORT_LINK_CLASS}>
        Abrí un caso en Soporte
      </button>
    ) : (
      <Link href={`/residence/${residenceId}/support`} className={SUPPORT_LINK_CLASS}>
        Abrí un caso en Soporte
      </Link>
    );
    const payDeadline = !awaitingConfirmation && !collection?.paymentCaseOpen && !collection?.report?.issueOpen ? describePaymentDeadline(paymentDeadlineAt) : null;
    return (
      <div className="space-y-4">
        {payDeadline && (
          <p className={`flex items-start gap-2 rounded-field px-4 py-3 text-sm ${payDeadline.urgent ? "bg-danger-bg text-danger-fg" : "bg-sand-100 text-ink-soft"}`}>
            <Icon name="schedule" className="mt-0.5 text-base" />
            <span>
              <span className="font-bold">
                {payDeadline.relative} ({payDeadline.absolute})
              </span>
              . Si antes no confirmás el pago, la solicitud vence y se cierra.
            </span>
          </p>
        )}
        {collection?.report && (
          <PaymentReportPanel
            applicationId={applicationId}
            report={collection.report}
            canAct={allowed.residencePayment}
            isOwner={collection.isOwner}
            isMinor={collection.isMinor}
            methods={collection.methods}
            currentMethodKey={collection.chosen?.mode === "enabled_methods" ? (collection.methods.find((m) => m.label === collection.chosen?.methodLabel)?.key ?? null) : null}
          />
        )}
        {collection?.phase === "choose" ? (
          <>
            <CollectionPaymentPanel applicationId={applicationId} collection={collection} canAct={allowed.residencePayment} mode="choose" />
            {whatsappUrl && <WhatsappLink url={whatsappUrl} isMinor={collection.isMinor} />}
          </>
        ) : (
          <>
            <form action={paymentFormAction} className={`rounded-card border p-4 ${awaitingConfirmation ? "border-warning-fg bg-warning-bg" : "border-sand-200 bg-sand-50"}`}>
              <fieldset disabled={!allowed.residencePayment} className="m-0 min-w-0 border-0 p-0">
                <h3 className="font-bold text-ink">
                  {awaitingConfirmation ? "Confirmá el pago recibido" : "Esperando el pago del estudiante"}
                </h3>
                <p className="mt-1 text-sm text-ink-soft">
                  {awaitingConfirmation
                    ? "Revisá que el importe ya esté en tu cuenta o en tu poder y confirmalo acá."
                    : collection?.chosen?.mode === "whatsapp_direct"
                      ? "Escribile para coordinar el pago y confirmá acá cuando lo recibas."
                      : "Confirmá acá cuando recibas el pago directo del estudiante."}
                </p>
                <div className="mt-3 rounded-field bg-sand-100 px-4 py-3">
                  <p className="text-xs font-bold text-ink-soft">Monto acordado</p>
                  {agreedAmount ? (
                    <p className="mt-0.5 text-sm text-ink">
                      <span className="text-lg font-bold tabular-nums">{formatUsd(agreedAmount.usd)}</span>
                      <span className="ml-2 tabular-nums text-ink-soft">· {formatArs(agreedAmount.ars)}</span>
                    </p>
                  ) : (
                    <p role="alert" className="mt-0.5 text-sm text-danger-fg">
                      No pudimos determinar el monto de la reserva. Escribile a Soporte.
                    </p>
                  )}
                  {received && agreedAmount && (
                    <p className="mt-1 text-xs text-ink-soft">
                      Se registra en {received.currency === "ARS" ? "pesos" : "dólares"} · {received.methodLabel}
                    </p>
                  )}
                </div>

                {paymentState.status === "error" && (
                  <p role="alert" className="mt-3 rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
                    {paymentState.message}
                  </p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  disabled={!agreedAmount || isPaymentPending || !allowed.residencePayment}
                  className="mt-4 w-full sm:w-auto"
                >
                  {isPaymentPending ? "Confirmando…" : "Marcar pago recibido"}
                </Button>
                <p className="mt-2 text-xs text-ink-soft">{RESIDENCE_PAYMENT_RECEIVED_LABEL}</p>
                {supportLink && (
                  <p className="mt-2 text-xs text-ink-soft">¿Recibiste otro monto o moneda? {supportLink}.</p>
                )}
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-medium text-forest-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                    Adjuntar un recibo (opcional)
                  </summary>
                  <label className="mt-2 block text-sm font-medium text-ink" htmlFor="receipt_file">
                    Recibo o evidencia
                  </label>
                  <input
                    id="receipt_file"
                    name="receipt_file"
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="mt-1.5 block w-full text-sm text-ink-soft file:mr-3 file:rounded-field file:border-0 file:bg-forest-tint file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-forest-700"
                  />
                </details>
              </fieldset>
              <div className="mt-3">
                <PermissionHint missing={allowed.residencePayment ? [] : ["payments.residence"]} />
              </div>
            </form>
            {collection?.chosen && <ChosenCollectionSummary collection={collection} />}
            {whatsappUrl && <WhatsappLink url={whatsappUrl} isMinor={collection?.isMinor ?? false} />}
          </>
        )}
        {collection && (
          <PaymentSupportCaseForm
            action={openResidencePaymentCase.bind(null, applicationId)}
            caseOpen={collection.paymentCaseOpen}
            disabled={!allowed.residencePayment}
            open={caseFormOpen}
            onOpenChange={setCaseFormOpen}
          />
        )}
      </div>
    );
  }

  if (["residence_payment_reported", "converted_to_reservation"].includes(status)) {
    // H01: el texto sale del estado REAL de la reserva (cancelada, vencida, confirmada…), no de un
    // "fee pendiente" fijo.
    const visible = getVisibleStatus({ applicationStatus: status, reservation, viewer: "residence" });
    return (
      <p className={`text-sm font-medium ${visible.tone === "sage" ? "text-success-fg" : "text-ink-soft"}`}>
        {visible.helper ||
          (visible.source === "application" ? "Marcaste el pago como recibido. La reserva está en proceso." : visible.label)}
      </p>
    );
  }

  // Solo "Nueva" y "En revisión" admiten acciones de la residencia (docs/04 §5.4). Cualquier otro estado
  // (en disputa, condiciones aceptadas, desconocido) se explica con texto en vez de ofrecer botones que el
  // servidor rechazaría.
  if (!["submitted", "under_review"].includes(status)) {
    return (
      <p className="text-sm text-ink-soft">
        {visibleStatus.helper || "No hay acciones disponibles para esta solicitud en este momento."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {simpleError && (
        <p role="alert" className="rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
          {simpleError}
        </p>
      )}

      <p className="flex items-start gap-2 rounded-field bg-sand-100 px-4 py-3 text-sm text-ink-soft">
        <Icon name="info" className="mt-0.5 text-base" />
        <span>
          <span className="font-bold text-ink">Establecer contacto equivale a aceptar la solicitud.</span> Desde ahí
          tenés 48 h para habilitar el pago; si no, la solicitud vence. Después: contacto → habilitar pago → marcar pago
          recibido.
        </span>
      </p>

      <div className="flex flex-wrap gap-3">
        {status === "submitted" && (
          <Button
            variant="outline"
            disabled={isPending || !allowed.reviewContact}
            onClick={() => runSimpleAction(() => markUnderReview(applicationId))}
          >
            Marcar en revisión
          </Button>
        )}
        <Button disabled={isPending || !allowed.reviewContact} onClick={() => runSimpleAction(() => establishContact(applicationId))}>
          Establecer contacto
        </Button>
        <Button variant="outline" disabled={isPending || !allowed.reject} onClick={() => setShowRejectForm((v) => !v)}>
          Rechazar
        </Button>
      </div>
      <PermissionHint missing={[...(allowed.reviewContact ? [] : ["applications.review_contact" as const]), ...(allowed.reject ? [] : ["applications.reject" as const])]} />

      {rejectFormNode}
    </div>
  );
}
