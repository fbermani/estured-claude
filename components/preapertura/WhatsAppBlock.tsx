"use client";

import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { WhatsAppFields } from "@/components/preapertura/WhatsAppFields";
import { FormAlert, SubmitButton } from "@/components/preapertura/FormParts";
import { whatsappAction, type WhatsAppState } from "@/app/(preapertura)/preregistro/whatsapp/actions";
import { WHATSAPP_GUARDIAN_LABEL } from "@/lib/legal/clauses";
import type { WhatsAppView } from "@/lib/whatsapp/view";

/** WhatsApp en «Registro listo» y en el perfil (DR86): sumar el número, darse de baja y autorizar al hijo/a menor. */
export function WhatsAppBlock({ view }: { view: WhatsAppView }) {
  const [state, action, isPending] = useActionState<WhatsAppState, FormData>(whatsappAction, { status: "idle" });
  const send = (intent: string) => {
    const data = new FormData();
    data.set("intent", intent);
    startTransition(() => action(data));
  };
  const { own, child } = view;

  return (
    <div className="grid gap-3 text-left">
      {state.message && <FormAlert title={state.message} />}

      {child && (
        <div className="grid gap-2 rounded-card bg-cream p-4">
          <p className="font-bold text-ink">
            {child.authorized ? "Autorizaste los avisos de tu hijo/a" : "Tu hijo/a quiere avisos por WhatsApp"}
          </p>
          <p className="text-sm text-ink-soft">
            Número {child.maskedPhone}. {child.authorized ? "Podés retirar la autorización cuando quieras." : WHATSAPP_GUARDIAN_LABEL}
          </p>
          <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={() => send(child.authorized ? "revoke" : "authorize")}>
            {child.authorized ? "Retirar autorización" : "Autorizar"}
          </Button>
        </div>
      )}

      {own ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-field border-[1.5px] border-line px-3 py-2.5">
          <p className="min-w-0 text-sm text-ink">
            <b>WhatsApp {own.maskedPhone}.</b> {own.waitingGuardian ? "Falta que tu familiar lo autorice." : "Avisos activados."}
          </p>
          <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={() => send("remove")}>
            Dejar de recibir
          </Button>
        </div>
      ) : (
        <details className="rounded-field border-[1.5px] border-line px-3 py-2.5">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-ink">Sumar mi WhatsApp (opcional)</summary>
          <form
            className="mt-2 grid gap-3"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              startTransition(() => action(data));
            }}
          >
            <input type="hidden" name="intent" value="save" />
            <WhatsAppFields errors={state.fieldErrors} />
            <SubmitButton isPending={isPending} idle="Guardar" pending="Guardando…" />
          </form>
        </details>
      )}
    </div>
  );
}
