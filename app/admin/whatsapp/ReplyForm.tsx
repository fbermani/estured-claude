"use client";

import { useActionState, useEffect, useRef } from "react";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { cmd } from "@/components/admin/ui/tokens";
import { Textarea } from "@/components/ui/Input";
import { replyWhatsAppAction, type ReplyActionState } from "@/app/admin/whatsapp/actions";

const initialState: ReplyActionState = { status: "idle" };

export function ReplyForm({ conversationId }: { conversationId: string }) {
  const [state, formAction, isPending] = useActionState(replyWhatsAppAction.bind(null, conversationId), initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "sent") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-4 space-y-3">
      <Textarea label="Tu respuesta" name="body" rows={3} maxLength={1000} required />
      <div className="flex items-center gap-3">
        <AdminButton type="submit" variant="primary" disabled={isPending}>
          {isPending ? "Enviando…" : "Enviar por WhatsApp"}
        </AdminButton>
        {state.status !== "idle" && (
          <p role={state.status === "error" ? "alert" : "status"} className="text-sm" style={{ color: state.status === "error" ? cmd.rose : cmd.onSurfaceVariant }}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
