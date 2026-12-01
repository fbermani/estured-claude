import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CounterRow, OpsEventForReport, StudentLite } from "@/lib/admin/preapertura/summary";

/**
 * Lecturas del panel de preapertura (DR83). Solo service role (las tablas no tienen policies). Topes altos pero fijos: la preapertura
 * maneja cientos o pocos miles de registros; si se superan, el panel lo avisa (`truncated`).
 */

export const MAX_ROWS = 5000;

export type StudentRow = StudentLite & {
  id: string;
  user_id: string;
  registration_number: number | null;
  email: string | null;
  age: number | null;
  consent_comunidad: boolean;
  attribution: Record<string, string> | null;
  invited_by_email: string | null;
};

export type FamilyRow = {
  id: string;
  user_id: string;
  created_at: string;
  is_test: boolean;
  email: string | null;
  attribution: Record<string, string> | null;
  invitee_email: string | null;
  invite_expires_at: string | null;
  invite_redeemed_at: string | null;
  linked_student: { registration_number: number | null; first_name: string | null; email: string | null } | null;
  link_status: string | null;
};

export type ResidenceRow = {
  id: string;
  created_at: string;
  residence_name: string;
  neighborhood: string | null;
  address: string | null;
  contact_name: string;
  email: string;
  phone: string;
  instagram_or_web: string | null;
  approx_beds: number | null;
  status: string;
  admin_notes: string | null;
  email_confirmed_at: string | null;
  is_test: boolean;
  attribution: Record<string, string> | null;
};

export type OpsEventRow = OpsEventForReport & { user_id: string | null; resolved_at: string | null };

function ageFrom(birth: string | null, now = new Date()): number | null {
  if (!birth) return null;
  const b = new Date(`${birth}T12:00:00Z`);
  if (Number.isNaN(b.getTime())) return null;
  let age = now.getUTCFullYear() - b.getUTCFullYear();
  const m = now.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}

async function emailsById(admin: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(ids.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 300) {
    const { data } = await admin.from("users").select("id, email").in("id", unique.slice(i, i + 300));
    for (const u of (data ?? []) as { id: string; email: string | null }[]) if (u.email) map.set(u.id, u.email);
  }
  return map;
}

type RawPreap = {
  id: string;
  user_id: string;
  role: string;
  created_at: string;
  is_test: boolean | null;
  registration_number: number | null;
  birth_date: string | null;
  first_name: string | null;
  university: string | null;
  career: string | null;
  country: string | null;
  province: string | null;
  entry_month: number | null;
  entry_year: number | null;
  entry_unsure: boolean;
  room_type: string | null;
  habits: string[] | null;
  interests: string[] | null;
  current_residence: string | null;
  consent_comunidad: boolean;
  invited_by_user_id: string | null;
  attribution: Record<string, string> | null;
};

const PREAP_COLUMNS =
  "id, user_id, role, created_at, is_test, registration_number, birth_date, first_name, university, career, country, province, entry_month, entry_year, entry_unsure, room_type, habits, interests, current_residence, consent_comunidad, invited_by_user_id, attribution";

export async function loadStudents(admin: SupabaseClient): Promise<{ rows: StudentRow[]; truncated: boolean; error: boolean }> {
  const { data, error } = await admin
    .from("preapertura_estudiantes")
    .select(PREAP_COLUMNS)
    .eq("role", "student")
    .order("created_at", { ascending: false })
    .limit(MAX_ROWS);
  if (error) return { rows: [], truncated: false, error: true };
  const raw = (data ?? []) as RawPreap[];
  const emails = await emailsById(admin, raw.flatMap((r) => [r.user_id, r.invited_by_user_id ?? ""]));
  const rows = raw.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    created_at: r.created_at,
    is_test: Boolean(r.is_test),
    registration_number: r.registration_number,
    email: emails.get(r.user_id) ?? null,
    age: ageFrom(r.birth_date),
    first_name: r.first_name,
    university: r.university,
    career: r.career,
    country: r.country,
    province: r.province,
    entry_month: r.entry_month,
    entry_year: r.entry_year,
    entry_unsure: r.entry_unsure,
    room_type: r.room_type,
    habits: r.habits ?? [],
    interests: r.interests ?? [],
    current_residence: r.current_residence,
    consent_comunidad: r.consent_comunidad,
    invited_by_user_id: r.invited_by_user_id,
    invited_by_email: r.invited_by_user_id ? (emails.get(r.invited_by_user_id) ?? null) : null,
    attribution: r.attribution,
  }));
  return { rows, truncated: raw.length >= MAX_ROWS, error: false };
}

export async function loadFamilies(admin: SupabaseClient): Promise<{ rows: FamilyRow[]; error: boolean }> {
  const { data, error } = await admin
    .from("preapertura_estudiantes")
    .select("id, user_id, created_at, is_test, attribution")
    .eq("role", "family")
    .order("created_at", { ascending: false })
    .limit(MAX_ROWS);
  if (error) return { rows: [], error: true };
  const fams = (data ?? []) as { id: string; user_id: string; created_at: string; is_test: boolean | null; attribution: Record<string, string> | null }[];
  const ids = fams.map((f) => f.user_id);

  const invites = new Map<string, { invitee_email: string; expires_at: string; redeemed_at: string | null; redeemed_by_user_id: string | null }>();
  for (let i = 0; i < ids.length; i += 300) {
    const { data: inv } = await admin
      .from("preapertura_invitaciones")
      .select("inviter_user_id, invitee_email, expires_at, redeemed_at, redeemed_by_user_id")
      .in("inviter_user_id", ids.slice(i, i + 300));
    for (const row of (inv ?? []) as { inviter_user_id: string; invitee_email: string; expires_at: string; redeemed_at: string | null; redeemed_by_user_id: string | null }[]) {
      invites.set(row.inviter_user_id, row);
    }
  }

  const studentIds = [...invites.values()].map((v) => v.redeemed_by_user_id).filter((v): v is string => Boolean(v));
  const students = new Map<string, { registration_number: number | null; first_name: string | null }>();
  if (studentIds.length > 0) {
    const { data: st } = await admin.from("preapertura_estudiantes").select("user_id, registration_number, first_name").in("user_id", studentIds);
    for (const s of (st ?? []) as { user_id: string; registration_number: number | null; first_name: string | null }[]) students.set(s.user_id, s);
  }

  // Estado del vínculo: `family_links` une perfil de estudiante y miembro familiar (pendiente hasta que el estudiante lo apruebe).
  const linkStatus = new Map<string, string>();
  if (ids.length > 0) {
    const { data: members } = await admin.from("family_members").select("id, user_id").in("user_id", ids);
    const memberByUser = new Map(((members ?? []) as { id: string; user_id: string }[]).map((m) => [m.id, m.user_id]));
    if (memberByUser.size > 0) {
      const { data: links } = await admin.from("family_links").select("family_member_id, status").in("family_member_id", [...memberByUser.keys()]);
      for (const l of (links ?? []) as { family_member_id: string; status: string }[]) {
        const userId = memberByUser.get(l.family_member_id);
        if (userId) linkStatus.set(userId, l.status);
      }
    }
  }

  const emails = await emailsById(admin, [...ids, ...studentIds]);
  const rows: FamilyRow[] = fams.map((f) => {
    const inv = invites.get(f.user_id);
    const studentId = inv?.redeemed_by_user_id ?? null;
    const st = studentId ? students.get(studentId) : undefined;
    return {
      id: f.id,
      user_id: f.user_id,
      created_at: f.created_at,
      is_test: Boolean(f.is_test),
      email: emails.get(f.user_id) ?? null,
      attribution: f.attribution,
      invitee_email: inv?.invitee_email ?? null,
      invite_expires_at: inv?.expires_at ?? null,
      invite_redeemed_at: inv?.redeemed_at ?? null,
      linked_student: studentId ? { registration_number: st?.registration_number ?? null, first_name: st?.first_name ?? null, email: emails.get(studentId) ?? null } : null,
      link_status: linkStatus.get(f.user_id) ?? null,
    };
  });
  return { rows, error: false };
}

export async function loadResidences(admin: SupabaseClient): Promise<{ rows: ResidenceRow[]; error: boolean }> {
  const { data, error } = await admin
    .from("residence_signup_requests")
    .select("id, created_at, residence_name, neighborhood, address, contact_name, email, phone, instagram_or_web, approx_beds, status, admin_notes, email_confirmed_at, is_test, attribution")
    .order("created_at", { ascending: false })
    .limit(MAX_ROWS);
  if (error) return { rows: [], error: true };
  return { rows: ((data ?? []) as ResidenceRow[]).map((r) => ({ ...r, is_test: Boolean(r.is_test) })), error: false };
}

export async function loadCounters(admin: SupabaseClient, fromDay: string): Promise<{ rows: CounterRow[]; error: boolean }> {
  const { data, error } = await admin.from("ops_daily_counters").select("day, metric, key, count").gte("day", fromDay).limit(20000);
  if (error) return { rows: [], error: true };
  return { rows: (data ?? []) as CounterRow[], error: false };
}

/** Totales históricos de visitas (todas las fechas): visitas y vistas por página. */
export async function loadVisitTotals(admin: SupabaseClient): Promise<{ rows: CounterRow[]; error: boolean }> {
  const { data, error } = await admin.from("ops_daily_counters").select("day, metric, key, count").in("metric", ["visit", "uv"]).limit(20000);
  if (error) return { rows: [], error: true };
  return { rows: (data ?? []) as CounterRow[], error: false };
}

export const EVENTS_PAGE = 50;

export async function loadEvents(
  admin: SupabaseClient,
  filter: { kind?: string | null; open?: boolean; page: number },
): Promise<{ rows: OpsEventRow[]; total: number; error: boolean }> {
  let q = admin
    .from("ops_events")
    .select("id, created_at, kind, flow, code, route, user_id, email_masked, message, detail, commit_sha, resolved_at", { count: "exact" })
    .neq("kind", "cron_run")
    .order("created_at", { ascending: false });
  if (filter.kind) q = q.eq("kind", filter.kind);
  if (filter.open) q = q.is("resolved_at", null);
  const from = Math.max(0, filter.page - 1) * EVENTS_PAGE;
  const { data, count, error } = await q.range(from, from + EVENTS_PAGE - 1);
  if (error) return { rows: [], total: 0, error: true };
  return { rows: (data ?? []) as OpsEventRow[], total: count ?? 0, error: false };
}

export type Health = {
  lastCron: { created_at: string; code: string; detail: Record<string, unknown> | null } | null;
  lastCronOk: string | null;
  errors24h: { server: number; client: number; failures: number };
  openEvents: number;
  error: boolean;
};

export async function loadHealth(admin: SupabaseClient): Promise<Health> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [last, lastOk, server, client, failures, open] = await Promise.all([
    admin.from("ops_events").select("created_at, code, detail").eq("kind", "cron_run").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("ops_events").select("created_at").eq("kind", "cron_run").eq("code", "ok").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("ops_events").select("id", { count: "exact", head: true }).eq("kind", "server_error").gte("created_at", since),
    admin.from("ops_events").select("id", { count: "exact", head: true }).eq("kind", "client_error").gte("created_at", since),
    admin.from("ops_events").select("id", { count: "exact", head: true }).eq("kind", "failure").gte("created_at", since),
    admin.from("ops_events").select("id", { count: "exact", head: true }).neq("kind", "cron_run").is("resolved_at", null),
  ]);
  return {
    lastCron: (last.data as Health["lastCron"]) ?? null,
    lastCronOk: (lastOk.data as { created_at: string } | null)?.created_at ?? null,
    errors24h: { server: server.count ?? 0, client: client.count ?? 0, failures: failures.count ?? 0 },
    openEvents: open.count ?? 0,
    error: Boolean(last.error || server.error),
  };
}
