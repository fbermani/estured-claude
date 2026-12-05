import type { SupabaseClient } from "@supabase/supabase-js";
import { cmd } from "@/components/admin/ui/tokens";
import { WhatsAppInviteButton } from "@/components/admin/preapertura/WhatsAppInviteButton";
import { whatsappSendConfig } from "@/lib/whatsapp/client";
import { buildAddPhoneEmail } from "@/lib/whatsapp/emails";
import { INVITE_BATCH, pendingInvites } from "@/lib/whatsapp/inviteMails";
import { SITE_URL } from "@/lib/siteUrl";

const STATUS_LABEL: Record<string, string> = { accepted: "Aceptado", sent: "Enviado", delivered: "Entregado", read: "Leído", failed: "Falló" };

/** Estado de WhatsApp (DR86): interruptor, permisos, últimos mensajes y el mail único. Sin teléfonos. */
export async function WhatsAppView({ admin }: { admin: SupabaseClient }) {
  const [active, optedOut, messages, pending] = await Promise.all([
    admin.from("whatsapp_contacts").select("user_id", { count: "exact", head: true }).is("opted_out_at", null),
    admin.from("whatsapp_contacts").select("user_id", { count: "exact", head: true }).not("opted_out_at", "is", null),
    admin.from("whatsapp_messages").select("id, kind, template, status, error_code, status_at").order("status_at", { ascending: false }).limit(20),
    pendingInvites(admin),
  ]);
  if (active.error || messages.error) return <p className="text-sm">Falta aplicar la migración 0120 en esta base.</p>;
  const rows = messages.data as { id: string; kind: string | null; template: string | null; status: string; error_code: number | null; status_at: string }[];
  const preview = buildAddPhoneEmail({ url: `${SITE_URL}/preregistro/listo` });

  return (
    <div className="space-y-4 text-sm" style={{ color: cmd.onSurface }}>
      <p>
        Envíos <b>{whatsappSendConfig() ? "encendidos" : "apagados"}</b>. Con permiso: <b className="tabular-nums">{active.count ?? 0}</b>. Bajas:{" "}
        <b className="tabular-nums">{optedOut.count ?? 0}</b>.
      </p>

      <section aria-labelledby="wa-invite" className="space-y-2 rounded-card p-4" style={{ border: `1.5px solid ${cmd.border}` }}>
        <h2 id="wa-invite" className="font-bold">Mail «Sumá tu WhatsApp»</h2>
        <p>
          Sin teléfono y sin este mail: <b className="tabular-nums">{pending?.length ?? 0}</b>. Sale de a {INVITE_BATCH}.
        </p>
        <details>
          <summary className="min-h-9 cursor-pointer font-bold">Ver el mail: «{preview.subject}»</summary>
          <iframe title="Vista previa del mail" srcDoc={preview.html} sandbox="" className="mt-2 h-96 w-full rounded-field" style={{ border: `1.5px solid ${cmd.border}` }} />
        </details>
        {pending && pending.length > 0 && <WhatsAppInviteButton count={Math.min(pending.length, INVITE_BATCH)} />}
      </section>

      <section aria-labelledby="wa-messages" className="space-y-2">
        <h2 id="wa-messages" className="font-bold">Últimos mensajes</h2>
        {rows.length === 0 ? (
          <p>Todavía no hay mensajes.</p>
        ) : (
          <ul className="space-y-1">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap gap-x-3 tabular-nums">
                <b>{STATUS_LABEL[row.status] ?? row.status}</b>
                <span>{row.template ?? "sin plantilla"}</span>
                <span>{new Date(row.status_at).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}</span>
                {row.error_code != null && <span>Error {row.error_code}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
