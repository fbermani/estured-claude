import { describe, expect, it } from "vitest";
import { isDue } from "@/lib/preapertura/inviteReminders";

const H = 3_600_000;
const now = Date.parse("2026-12-10T12:00:00Z");
const base = { expires_at: "2027-01-01T00:00:00Z", reminded_at: null, reminder_count: 0 };

describe("recordatorios de invitación", () => {
  it("primero espera 24 h desde el alta", () => {
    expect(isDue({ ...base, created_at: new Date(now - 23 * H).toISOString() }, now)).toBe(false);
    expect(isDue({ ...base, created_at: new Date(now - 25 * H).toISOString() }, now)).toBe(true);
  });
  it("después espera 48 h y para en 2", () => {
    const created_at = new Date(now - 200 * H).toISOString();
    expect(isDue({ ...base, created_at, reminded_at: new Date(now - 10 * H).toISOString(), reminder_count: 1 }, now)).toBe(false);
    expect(isDue({ ...base, created_at, reminded_at: new Date(now - 50 * H).toISOString(), reminder_count: 1 }, now)).toBe(true);
    expect(isDue({ ...base, created_at, reminded_at: new Date(now - 50 * H).toISOString(), reminder_count: 2 }, now)).toBe(false);
  });
  it("no recuerda invitaciones vencidas", () => {
    expect(isDue({ ...base, expires_at: "2026-12-01T00:00:00Z", created_at: "2026-11-01T00:00:00Z" }, now)).toBe(false);
  });
});
