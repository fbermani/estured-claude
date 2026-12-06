"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { openStudentPaymentProof } from "@/app/residence/[residence_id]/applications/[id]/payment/reportActions";

const LINK_BASE =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest";

type Proof = { url: string; downloadUrl: string; kind: "image" | "pdf" | "other"; fileName: string };

/**
 * «Ver comprobante» (DR88 (g)): popup accesible con la imagen o el PDF embebido y un botón «Descargar» explícito. Nunca descarga solo.
 * Los links son firmados y duran 5 minutos: se piden al servidor (que revalida el permiso y deja una fila de auditoría) cada vez que se
 * abre, y si vencen mientras el popup está abierto se avisa cómo volver a abrirlo. Presentación: no decide nada de permisos.
 */
export function ProofViewerButton({ applicationId, disabled }: { applicationId: string; disabled: boolean }) {
  const [proof, setProof] = useState<Proof | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const [isOpening, startOpen] = useTransition();

  function open() {
    setError(null);
    setBroken(false);
    startOpen(async () => {
      const result = await openStudentPaymentProof(applicationId);
      if (result.ok) setProof(result);
      else setError(result.error);
    });
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={disabled || isOpening} onClick={open}>
        {isOpening ? "Abriendo…" : "Ver comprobante"}
      </Button>
      {error && (
        <p role="alert" className="w-full rounded-field bg-danger-bg px-3 py-2 text-sm font-medium text-danger-fg">
          {error}
        </p>
      )}
      <Dialog open={proof !== null} onClose={() => setProof(null)} labelledBy="proof-viewer-title" maxWidthClass="sm:max-w-3xl">
        {proof && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-line-2 px-5 py-4">
              <h2 id="proof-viewer-title" className="text-base font-bold text-ink">
                Comprobante de pago
              </h2>
              <button
                type="button"
                onClick={() => setProof(null)}
                aria-label="Cerrar el comprobante"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <Icon name="close" className="text-xl" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-sand-100 p-3">
              {broken ? (
                <p role="alert" className="rounded-field bg-warning-bg px-4 py-3 text-sm text-warning-fg">
                  El link del comprobante venció o no se pudo mostrar. Cerrá esta ventana y volvé a tocar «Ver comprobante».
                </p>
              ) : proof.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- link firmado temporal, no sirve para next/image
                <img
                  src={proof.url}
                  alt="Comprobante de pago que adjuntó el estudiante"
                  onError={() => setBroken(true)}
                  className="mx-auto max-h-[60vh] w-auto max-w-full rounded-field object-contain"
                />
              ) : proof.kind === "pdf" ? (
                <iframe src={proof.url} title="Comprobante de pago en PDF" className="h-[60vh] w-full rounded-field bg-paper" />
              ) : (
                <p className="rounded-field bg-paper px-4 py-3 text-sm text-ink-soft">
                  Este archivo no se puede mostrar acá. Descargalo para verlo.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-2 px-5 py-4">
              <p className="text-xs text-ink-soft">El link dura 5 minutos. Solo lo ve tu equipo.</p>
              <div className="flex flex-wrap gap-2">
                {proof.kind === "pdf" && (
                  <a href={proof.url} target="_blank" rel="noopener noreferrer" className={`${LINK_BASE} border-[1.5px] border-line-2 bg-paper text-ink hover:border-forest hover:bg-forest-tint`}>
                    Abrir en otra pestaña
                  </a>
                )}
                <a href={proof.downloadUrl} download={proof.fileName} data-autofocus className={`${LINK_BASE} bg-forest text-white hover:bg-forest-600`}>
                  Descargar
                </a>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
