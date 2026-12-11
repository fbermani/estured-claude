import { InviteRemindersButton } from "@/components/admin/preapertura/InviteRemindersButton";
import { NudgeButton } from "@/components/admin/preapertura/NudgeButton";
import Link from "next/link";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { cmd } from "@/components/admin/ui/tokens";
import { ActionForm } from "@/app/admin/solicitudes-alta/ActionForm";
import { toggleTestAction } from "@/app/admin/preapertura/actions";
import type { FamilyRow, ResidenceRow, StudentRow } from "@/lib/admin/preapertura/data";
import { entryLabel, profileComplete, roomLabel } from "@/lib/admin/preapertura/summary";
import { SIGNUP_STATUS_LABEL } from "@/lib/residenceSignup/rules";
import { Empty, Table, Td, fmtDateTime } from "@/components/admin/preapertura/parts";

export const LIST_PAGE = 50;

const source = (a: Record<string, string> | null) => (a ? [a.utm_source, a.utm_campaign, a.utm_content].filter(Boolean).join(" / ") || null : null);

function TestToggle({ id, table, isTest }: { id: string; table: "registros" | "residencias"; isTest: boolean }) {
  return (
    <ActionForm action={toggleTestAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="tabla" value={table} />
      <input type="hidden" name="valor" value={isTest ? "0" : "1"} />
      <button type="submit" className="cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurfaceVariant }}>
        {isTest ? "Quitar «prueba»" : "Es prueba"}
      </button>
    </ActionForm>
  );
}

function Pager({ page, total, base }: { page: number; total: number; base: string }) {
  const pages = Math.max(1, Math.ceil(total / LIST_PAGE));
  if (pages <= 1) return null;
  const link = (p: number) => `${base}&pagina=${p}`;
  return (
    <nav aria-label="Páginas" className="flex items-center gap-3 text-sm">
      {page > 1 ? <Link href={link(page - 1)} className="font-bold" style={{ color: cmd.primary }}>Anterior</Link> : <span style={{ color: cmd.outline }}>Anterior</span>}
      <span className="tabular-nums" style={{ color: cmd.onSurfaceVariant }}>Página {page} de {pages}</span>
      {page < pages ? <Link href={link(page + 1)} className="font-bold" style={{ color: cmd.primary }}>Siguiente</Link> : <span style={{ color: cmd.outline }}>Siguiente</span>}
    </nav>
  );
}

function ListHeader({ count, tipo, showTests, tab }: { count: number; tipo: string; showTests: boolean; tab: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm tabular-nums" style={{ color: cmd.onSurfaceVariant }}>
        {count} {count === 1 ? "registro" : "registros"} · del más nuevo al más viejo
      </p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href={`?tab=${tab}${showTests ? "" : "&pruebas=1"}`} className="font-bold" style={{ color: cmd.primary }}>
          {showTests ? "Ocultar pruebas" : "Mostrar pruebas"}
        </Link>
        <a href={`/admin/preapertura/exportar?tipo=${tipo}`} className="inline-flex min-h-9 items-center rounded-full px-3 text-xs font-bold" style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>
          Descargar CSV
        </a>
      </div>
    </div>
  );
}

export function StudentsList({ rows, page, showTests, nudgeCount = null }: { rows: StudentRow[]; page: number; showTests: boolean; nudgeCount?: number | null }) {
  const visible = showTests ? rows : rows.filter((r) => !r.is_test);
  const slice = visible.slice((page - 1) * LIST_PAGE, page * LIST_PAGE);
  return (
    <div className="space-y-3">
      <ListHeader count={visible.length} tipo="estudiantes" showTests={showTests} tab="estudiantes" />
      {nudgeCount !== null && nudgeCount > 0 && <NudgeButton kind="profile" count={nudgeCount} />}
      {slice.length === 0 ? (
        <Empty>Todavía no hay estudiantes registrados.</Empty>
      ) : (
        <Table head={["N.º", "Fecha", "Estudiante", "Origen", "Estudia", "Busca", "Perfil", "Fuente", ""]}>
          {slice.map((r) => (
            <tr key={r.id} style={r.is_test ? { opacity: 0.6 } : undefined}>
              <Td nowrap>
                <b className="tabular-nums">{r.registration_number ?? "—"}</b>
              </Td>
              <Td nowrap muted>{fmtDateTime(r.created_at)}</Td>
              <Td>
                <span className="block font-bold">{r.first_name ?? "Sin nombre"}{r.age !== null ? `, ${r.age}` : ""}</span>
                <span className="block break-all">{r.email ?? "—"}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {r.is_test && <AdminBadge tone="violet">Prueba</AdminBadge>}
                  {r.age !== null && r.age < 18 && <AdminBadge tone="amber">Menor</AdminBadge>}
                  {r.invited_by_email && <AdminBadge tone="primary">Invitado por familiar</AdminBadge>}
                </span>
                {r.invited_by_email && <span className="mt-1 block break-all" style={{ color: cmd.outline }}>Familiar: {r.invited_by_email}</span>}
              </Td>
              <Td>{[r.province, r.country].filter(Boolean).join(", ") || null}</Td>
              <Td>
                <span className="block">{r.university ?? "—"}</span>
                <span className="block" style={{ color: cmd.outline }}>{r.career ?? ""}</span>
              </Td>
              <Td>
                <span className="block">{entryLabel(r) ?? "—"}</span>
                <span className="block" style={{ color: cmd.outline }}>{roomLabel(r.room_type) ?? ""}</span>
                {r.current_residence && <span className="block" style={{ color: cmd.outline }}>Hoy vive en: {r.current_residence}</span>}
              </Td>
              <Td>
                <span className="block">{profileComplete(r) ? "Completo" : "Falta"}</span>
                <span className="block" style={{ color: cmd.outline }}>{[...r.habits, ...r.interests].join(", ")}</span>
                <span className="block" style={{ color: cmd.outline }}>{r.consent_comunidad ? "En la comunidad" : "Fuera de la comunidad"}</span>
              </Td>
              <Td muted>{source(r.attribution)}</Td>
              <Td>
                <TestToggle id={r.id} table="registros" isTest={r.is_test} />
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} total={visible.length} base={`?tab=estudiantes${showTests ? "&pruebas=1" : ""}`} />
    </div>
  );
}

const LINK_LABEL: Record<string, string> = {
  pending_student_approval: "Falta que el estudiante lo apruebe",
  active: "Activo",
  rejected_by_student: "Rechazado por el estudiante",
  revoked_by_student: "Retirado por el estudiante",
  revoked_by_family: "Retirado por el familiar",
  suspended_minor_no_family: "Suspendido",
};

function inviteState(f: FamilyRow): { label: string; tone: "emerald" | "amber" | "rose" | "neutral" } {
  if (f.invite_redeemed_at) return { label: "Aceptada", tone: "emerald" };
  if (!f.invite_expires_at) return { label: "Sin invitación", tone: "neutral" };
  return new Date(f.invite_expires_at).getTime() < Date.now() ? { label: "Vencida", tone: "rose" } : { label: "Pendiente", tone: "amber" };
}

export function FamiliesList({ rows, page, showTests, nudgeCount = null }: { rows: FamilyRow[]; page: number; showTests: boolean; nudgeCount?: number | null }) {
  const visible = showTests ? rows : rows.filter((r) => !r.is_test);
  const pendingCount = rows.filter((r) => !r.is_test && inviteState(r).label === "Pendiente").length;
  const slice = visible.slice((page - 1) * LIST_PAGE, page * LIST_PAGE);
  return (
    <div className="space-y-3">
      <ListHeader count={visible.length} tipo="familiares" showTests={showTests} tab="familiares" />
      {(pendingCount > 0 || (nudgeCount ?? 0) > 0) && (
        <div className="flex flex-wrap items-center gap-3">
          {pendingCount > 0 && <InviteRemindersButton count={pendingCount} />}
          {nudgeCount !== null && nudgeCount > 0 && <NudgeButton kind="family" count={nudgeCount} />}
        </div>
      )}
      {slice.length === 0 ? (
        <Empty>Todavía no hay familiares registrados.</Empty>
      ) : (
        <Table head={["Fecha", "Familiar", "Invitó a", "Invitación", "Vínculo", "Fuente", ""]}>
          {slice.map((r) => {
            const state = inviteState(r);
            return (
              <tr key={r.id} style={r.is_test ? { opacity: 0.6 } : undefined}>
                <Td nowrap muted>{fmtDateTime(r.created_at)}</Td>
                <Td>
                  <span className="block break-all font-bold">{r.email ?? "—"}</span>
                  {r.is_test && <AdminBadge tone="violet">Prueba</AdminBadge>}
                </Td>
                <Td>
                  <span className="block break-all">{r.invitee_email ?? "—"}</span>
                  {r.linked_student && (
                    <span className="block" style={{ color: cmd.outline }}>
                      Se registró: {r.linked_student.first_name ?? r.linked_student.email ?? "—"}
                      {r.linked_student.registration_number ? ` (N.º ${r.linked_student.registration_number})` : ""}
                    </span>
                  )}
                </Td>
                <Td>
                  <AdminBadge tone={state.tone}>{state.label}</AdminBadge>
                  <span className="mt-1 block" style={{ color: cmd.outline }}>
                    {r.invite_redeemed_at ? `el ${fmtDateTime(r.invite_redeemed_at)}` : r.invite_expires_at ? `vence ${fmtDateTime(r.invite_expires_at)}` : ""}
                  </span>
                </Td>
                <Td>{r.link_status ? (LINK_LABEL[r.link_status] ?? r.link_status) : null}</Td>
                <Td muted>{source(r.attribution)}</Td>
                <Td>
                  <TestToggle id={r.id} table="registros" isTest={r.is_test} />
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pager page={page} total={visible.length} base={`?tab=familiares${showTests ? "&pruebas=1" : ""}`} />
    </div>
  );
}

export function ResidencesList({ rows, page, showTests }: { rows: ResidenceRow[]; page: number; showTests: boolean }) {
  const visible = showTests ? rows : rows.filter((r) => !r.is_test);
  const slice = visible.slice((page - 1) * LIST_PAGE, page * LIST_PAGE);
  return (
    <div className="space-y-3">
      <ListHeader count={visible.length} tipo="residencias" showTests={showTests} tab="residencias" />
      <p className="text-xs" style={{ color: cmd.outline }}>
        Datos cargados por la propia residencia, sin verificar. El contacto y los cambios de estado se hacen en{" "}
        <Link href="/admin/solicitudes-alta" className="font-bold underline" style={{ color: cmd.primary }}>Solicitudes de alta</Link>.
      </p>
      {slice.length === 0 ? (
        <Empty>Todavía no hay solicitudes de residencias.</Empty>
      ) : (
        <Table head={["Fecha", "Residencia", "Contacto", "Estado", "Fuente", ""]}>
          {slice.map((r) => (
            <tr key={r.id} style={r.is_test ? { opacity: 0.6 } : undefined}>
              <Td nowrap muted>{fmtDateTime(r.created_at)}</Td>
              <Td>
                <span className="block font-bold">{r.residence_name}</span>
                <span className="block" style={{ color: cmd.outline }}>{r.address ?? r.neighborhood ?? "Sin dirección"}{r.approx_beds ? ` · ~${r.approx_beds} camas` : ""}</span>
                {r.instagram_or_web && <span className="block break-all" style={{ color: cmd.outline }}>{r.instagram_or_web}</span>}
                {r.is_test && <AdminBadge tone="violet">Prueba</AdminBadge>}
              </Td>
              <Td>
                <span className="block font-bold">{r.contact_name}</span>
                <a href={`mailto:${r.email}`} className="block break-all underline" style={{ color: cmd.primary }}>{r.email}</a>
                <a href={`https://wa.me/${r.phone.replace(/\D/g, "")}`} className="block underline" style={{ color: cmd.primary }} target="_blank" rel="noreferrer">{r.phone}</a>
              </Td>
              <Td>
                <span className="block">{SIGNUP_STATUS_LABEL[r.status as keyof typeof SIGNUP_STATUS_LABEL] ?? r.status}</span>
                <span className="block" style={{ color: cmd.outline }}>{r.email_confirmed_at ? "Email confirmado" : "Email sin confirmar"}</span>
                {r.admin_notes && <span className="block" style={{ color: cmd.outline }}>Nota: {r.admin_notes}</span>}
              </Td>
              <Td muted>{source(r.attribution)}</Td>
              <Td>
                <TestToggle id={r.id} table="residencias" isTest={r.is_test} />
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} total={visible.length} base={`?tab=residencias${showTests ? "&pruebas=1" : ""}`} />
    </div>
  );
}
