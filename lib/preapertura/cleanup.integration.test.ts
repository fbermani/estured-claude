import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { recordOpsEventNow } from "@/lib/ops/record";
import { createFamilyAccount, createStudentAccount } from "./accounts";

/** Usa Auth y la tabla users reales de estured-dev; simula la falla y limpia cada usuario en finally. */
describe("limpieza de altas incompletas en estured-dev", () => {
  it.each(["estudiante", "familiar"])("registra y permite reparar un borrado fallido de %s", async (role) => {
    const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid").hostname.split(".")[0];
    if (ref !== "gyfbtsuibmecefwovdgh") throw new Error("Esta prueba solo puede ejecutarse en estured-dev");
    const real = getSupabaseAdmin();
    if (!real) throw new Error("Faltan credenciales de estured-dev");

    let createdId: string | null = null;
    const fakeAdmin = new Proxy(real, {
      get(target, property) {
        if (property === "auth") return { admin: {
          createUser: async (input: Parameters<typeof target.auth.admin.createUser>[0]) => {
            const result = await target.auth.admin.createUser(input);
            createdId = result.data?.user?.id ?? null;
            return result;
          },
          deleteUser: async () => ({ data: null, error: { code: "test_delete_failed" } }),
        } };
        if (property === "from") return (table: string) => table === "user_roles"
          ? { insert: async () => ({ error: { code: "test_insert_failed" } }) }
          : target.from(table);
        return Reflect.get(target, property, target);
      },
    }) as SupabaseClient;
    const email = `test-preap-cleanup-${role}-${crypto.randomUUID()}@estured.test`;
    const meta = { ip: null, userAgent: "vitest" };
    try {
      const result = role === "estudiante"
        ? await createStudentAccount(fakeAdmin, { email, password: "Test-Estured-123!", birthDate: "2000-01-01", age: 26, isMinor: false, invitation: null, ...meta })
        : await createFamilyAccount(fakeAdmin, { email, password: "Test-Estured-123!", inviteeEmail: "child@estured.test", ...meta });
      expect(createdId).toBeTruthy();
      expect(result).toEqual({ ok: false, reason: "cleanup_uncertain", userId: createdId });
      const { data, error } = await real.from("users").select("id").eq("id", createdId!).maybeSingle();
      expect(error).toBeNull();
      expect(data?.id).toBe(createdId);
    } finally {
      if (createdId) {
        const deletion = await real.auth.admin.deleteUser(createdId);
        if (deletion.error) throw new Error(`No se pudo limpiar la cuenta de prueba: ${deletion.error.code}`);
        const check = await real.from("users").select("id").eq("id", createdId).maybeSingle();
        if (check.error || check.data) throw new Error("La cuenta de prueba no se limpió completamente");
      }
    }
  });

  it("guarda el identificador para Soporte aun si el usuario de Auth ya no existe", async () => {
    const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid").hostname.split(".")[0];
    if (ref !== "gyfbtsuibmecefwovdgh") throw new Error("Esta prueba solo puede ejecutarse en estured-dev");
    const real = getSupabaseAdmin();
    if (!real) throw new Error("Faltan credenciales de estured-dev");
    const code = `test_cleanup_${crypto.randomUUID()}`;
    const authId = crypto.randomUUID();
    try {
      // El guard de eventos de Vitest se desactiva solo durante esta prueba y solo para este evento de prueba.
      vi.stubEnv("VITEST", "");
      await recordOpsEventNow({ kind: "failure", flow: "test", code, detail: { auth_user_id: authId } });
      const result = await real.from("ops_events").select("user_id, detail").eq("code", code).single();
      expect(result.error).toBeNull();
      expect(result.data).toEqual({ user_id: null, detail: { auth_user_id: authId } });
    } finally {
      vi.unstubAllEnvs();
      const cleanup = await real.from("ops_events").delete().eq("code", code);
      if (cleanup.error) throw new Error(`No se pudo limpiar el evento de prueba: ${cleanup.error.code}`);
    }
  });
});
