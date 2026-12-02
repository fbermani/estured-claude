import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const notifyAdminsSafe = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({ notifyAdminsSafe }));

import { notifyRenewalFeeReported } from "@/lib/renewals/renewalFeeReportedNotice";

describe("notifyRenewalFeeReported (R8)", () => {
  it("avisa al admin sobre el pago del fee, sin nombres ni montos", async () => {
    const admin = {} as SupabaseClient;
    await notifyRenewalFeeReported(admin, "fee-9");
    expect(notifyAdminsSafe).toHaveBeenCalledTimes(1);
    const call = (notifyAdminsSafe.mock.calls[0] as unknown as [unknown, { entityType: string; entityId: string; body: string }])[1];
    expect(call).toMatchObject({ entityType: "estured_fee_payments", entityId: "fee-9" });
    expect(call.body).not.toMatch(/\$|USD|ARS/);
  });
});
