"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { DocumentAccessButton } from "@/components/admin/ui/DocumentAccessButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cmd } from "@/components/admin/ui/tokens";
import { approveFeesAction } from "@/app/admin/payments/actions";
import { FEE_RECEIPT_REASON } from "@/lib/payments/feeAdminLimits";
import { formatArs, formatUsd } from "@/lib/mock/exchange";
import type { FeeQueueRow } from "@/lib/payments/loadFeeQueue";

/** DR91: fees por resolver en el dashboard, con selección múltiple y aprobación por el monto exacto. */
export function FeeApprovalTable({ rows }: { rows: FeeQueueRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<{ id: string; name: string; error: string }[]>([]);
  const [summary, setSummary] = useState<string | null>(null);

  const approvable = rows.filter((r) => r.approvable);
  // El servidor aprueba hasta 20 por vez (QUICK_APPROVE_MAX): el botón muestra exactamente lo que se manda.
  const chosen = approvable.filter((r) => selected.has(r.id)).slice(0, 20);
  const sumOf = (currency: "ARS" | "USD") => chosen.filter((r) => r.currency === currency).reduce((sum, r) => sum + r.amount, 0);
  const total = [sumOf("ARS") ? formatArs(sumOf("ARS")) : null, sumOf("USD") ? formatUsd(sumOf("USD")) : null].filter(Boolean).join(" + ");
  const allSelected = approvable.length > 0 && chosen.length === Math.min(approvable.length, 20);
  const count = chosen.length === 1 ? "1 pago" : `${chosen.length} pagos`;

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const approve = () => {
    setConfirming(false);
    setErrors([]);
    setSummary(null);
    const items = chosen.map((r) => ({ feePaymentId: r.id, receiptFileId: r.receiptFileId as string }));
    startTransition(async () => {
      const response = await approveFeesAction(items);
      const failed = response.results.filter((r) => !r.ok);
      const ok = response.results.length - failed.length;
      // El nombre se guarda acá: un pago con error puede salir de la lista al actualizarse.
      setErrors(failed.map((r) => ({ id: r.feePaymentId, name: chosen.find((c) => c.id === r.feePaymentId)?.name ?? "Pago", error: r.error ?? "No se pudo aprobar." })));
      setSelected(new Set());
      setSummary(response.error ?? `Aprobados: ${ok}.${failed.length ? ` Con error: ${failed.length}.` : ""}`);
    });
  };

  return (
    <div>
      {approvable.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2" style={{ borderColor: cmd.border }}>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium" style={{ color: cmd.onSurfaceVariant }}>
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={allSelected}
              onChange={() => setSelected(allSelected ? new Set() : new Set(approvable.map((r) => r.id)))}
            />
            Elegir todos ({approvable.length})
          </label>
          <AdminButton type="button" variant="primary" disabled={chosen.length === 0 || pending} onClick={() => setConfirming(true)}>
            {pending ? "Aprobando…" : chosen.length === 0 ? "Aprobar" : `Aprobar ${count} · ${total}`}
          </AdminButton>
        </div>
      )}
      {summary && (
        <p role="status" className="px-4 pt-3 text-sm font-semibold" style={{ color: cmd.onSurface }}>
          {summary}
        </p>
      )}
      {errors.length > 0 && (
        <ul role="alert" className="space-y-1 px-4 py-2 text-sm font-medium" style={{ color: cmd.rose }}>
          {errors.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/payments?id=${e.id}`} className="underline">
                {e.name}
              </Link>
              : {e.error}
            </li>
          ))}
        </ul>
      )}
      {rows.length === 0 && (
        <p className="px-4 py-3 text-sm" style={{ color: cmd.outline }}>
          No hay pagos para resolver.
        </p>
      )}
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="border-b px-4 py-2 last:border-b-0" style={{ borderColor: cmd.border }}>
            <div className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-x-3 md:grid-cols-[1.75rem_1fr_9rem_5rem_8rem_4rem]">
              <input
                type="checkbox"
                className="h-5 w-5 disabled:opacity-30"
                aria-label={`Elegir el pago de ${row.name}`}
                disabled={!row.approvable}
                checked={selected.has(row.id)}
                onChange={() => toggle(row.id)}
              />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold" style={{ color: cmd.onSurface }}>
                  {row.name}
                  {row.flag && <AdminBadge tone="rose">{row.flag}</AdminBadge>}
                  {row.isRenewal && <AdminBadge tone="violet">Renovación</AdminBadge>}
                </p>
                <p className="truncate text-xs" style={{ color: cmd.outline }}>
                  {row.residence}
                </p>
              </div>
              <span className="text-right text-sm font-bold tabular-nums" style={{ color: cmd.onSurface }}>
                {row.amountLabel}
              </span>
              <span className="col-start-2 text-xs tabular-nums md:col-start-auto" style={{ color: cmd.outline }}>
                hace {row.waiting}
              </span>
              <span className="col-start-2 md:col-start-auto">
                {row.receiptFileId && <DocumentAccessButton fileId={row.receiptFileId} label="Comprobante ↗" quickReason={FEE_RECEIPT_REASON} />}
              </span>
              <Link
                href={`/admin/payments?id=${row.id}`}
                className="inline-flex min-h-11 items-center justify-end text-xs font-bold underline xl:min-h-0"
                style={{ color: cmd.primary }}
              >
                Abrir
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={confirming}
        title={`¿Viste acreditados ${count} por ${total}?`}
        description="Se confirman las reservas y se emiten los comprobantes. No se puede deshacer."
        confirmLabel="Sí, aprobar"
        onCancel={() => setConfirming(false)}
        onConfirm={approve}
      />
    </div>
  );
}
