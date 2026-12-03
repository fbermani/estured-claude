import { describe, expect, it, vi } from "vitest";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const delivered = vi.fn(async () => true);
vi.mock("@/lib/notifications/createNotification", () => ({ createNotification: (...a: unknown[]) => delivered(...(a as [])) }));

import { notifyAdmins } from "@/lib/audit";
import { notifySuperadminsCounted } from "@/lib/notifications/notifySuperadminsCounted";

const world = () =>
  createInMemorySupabase({
    user_roles: [
      { user_id: "a1", role: "admin", is_active: true },
      { user_id: "a2", role: "superadmin", is_active: true },
      { user_id: "revocado", role: "admin", is_active: false },
    ],
  }).client;
const params = { title: "t", body: "b", entityType: "e", entityId: "1" };

describe("avisos a admins", () => {
  it("notifyAdmins no avisa a roles inactivos", async () => {
    delivered.mockClear();
    expect(await notifyAdmins(world(), params)).toBe(2);
    expect(delivered).toHaveBeenCalledTimes(2);
  });

  it("notifySuperadminsCounted es true solo si algún aviso quedó guardado", async () => {
    expect(await notifySuperadminsCounted(world(), params)).toBe(true);
    delivered.mockResolvedValueOnce(false);
    expect(await notifySuperadminsCounted(world(), params)).toBe(false);
  });
});
