import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";
import { assertResidenceAccess, assertResidenceOwner, assertResidencePermission } from "@/lib/residences/access";
import { consentVersion } from "@/lib/legal/consentVersion";
import { LEGAL_DOCUMENTS } from "@/lib/legal/versions";

/**
 * DR80 (n): subir la versión de las Condiciones para residencias no pide reaceptación ni bloquea el panel. El acceso sale solo de
 * `residence_users`: un dueño cuyo único consentimiento es de una versión anterior sigue entrando. Si alguien agrega un control
 * por `consents`, este test lo marca: hay que decidir antes la reaceptación (docs/13 §5).
 */
function recordingClient(owner: { consentVersion: string }) {
  const { client } = createInMemorySupabase({
    residence_users: [{ user_id: "u-1", residence_id: "res-1", role: "owner", is_active: true, permissions: {} }],
    consents: [{ user_id: "u-1", consent_type: "residence_terms", version: owner.consentVersion }],
  });
  const tables: string[] = [];
  const base = client as unknown as { from: (t: string) => unknown };
  const proxy = { ...base, from: (t: string) => (tables.push(t), base.from(t)) };
  return { admin: proxy as unknown as SupabaseClient, tables };
}

describe("acceso al panel de la residencia con una versión vieja de las condiciones", () => {
  it("el dueño con el consentimiento de la versión anterior entra y opera; el panel no lee consents", async () => {
    const { admin, tables } = recordingClient({ consentVersion: "2026-11-27+sha256:aaaaaaaaaaaaaaaa" });
    expect(await assertResidenceAccess(admin, "u-1", "res-1")).toBe(true);
    expect((await assertResidenceOwner(admin, "u-1", "res-1")).ok).toBe(true);
    expect((await assertResidencePermission(admin, "u-1", "res-1", "applications.review_contact")).ok).toBe(true);
    expect(tables).toContain("residence_users");
    expect(tables).not.toContain("consents");
  });

  it("los consentimientos nuevos guardan la versión vigente con su hash", () => {
    const version = consentVersion("residence_terms");
    expect(version.startsWith(`${LEGAL_DOCUMENTS.residence_terms.version}+sha256:`)).toBe(true);
    expect(version).not.toContain("2026-11-27");
  });
});
