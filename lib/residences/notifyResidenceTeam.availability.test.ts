import { describe, expect, it } from "vitest";
import { buildResidenceTeamMessage, CATEGORY_BY_EVENT, filterTeamByEvent, IN_APP_ONLY_EVENTS, PERMISSION_BY_EVENT } from "@/lib/residences/notifyResidenceTeam";
import { notificationHref } from "@/lib/notifications/links";

const EVENTS = ["availability_stale", "availability_hidden"] as const;

describe("avisos de disponibilidad a la residencia (DR81 (l), Q5 y Q6)", () => {
  it("van a quien edita la disponibilidad, con push de plazos y mail", () => {
    for (const e of EVENTS) {
      expect(PERMISSION_BY_EVENT[e], e).toBe("operations.rooms_availability");
      expect(CATEGORY_BY_EVENT[e], e).toBe("deadlines");
      expect(IN_APP_ONLY_EVENTS.has(e), e).toBe(false);
    }
    const rows = [
      { user_id: "o", role: "owner" },
      { user_id: "con", role: "staff", permissions: { "operations.rooms_availability": true } },
      { user_id: "sin", role: "staff", permissions: { "operations.rooms_availability": false } },
    ];
    expect(filterTeamByEvent("availability_stale", rows).map((r) => r.user_id)).toEqual(["o", "con"]);
  });

  it("el texto es positivo, nombra la residencia, no culpa ni promete disponibilidad ni cita personas", () => {
    for (const e of EVENTS) {
      const m = buildResidenceTeamMessage(e, "Casa Norte");
      const all = `${m.title} ${m.body} ${m.subject} ${m.intro} ${m.cta}`;
      expect(all, e).toContain("Casa Norte");
      expect(m.subject.startsWith("EstuRed"), e).toBe(true);
      expect(m.body.toLowerCase(), e).toContain("te ayuda a gestionar");
      expect(m.body.toLowerCase(), e).toContain("sin costo");
      expect(all.toLowerCase(), e).not.toMatch(/mediaci|garantiz|reserva garantizada|no actualizaste|olvid|descuid|incumpl|culpa|penaliz|sanci/);
    }
  });

  it("el aviso de 30 días no dice que ya se ocultó; el de 45 días sí y cómo volver", () => {
    expect(buildResidenceTeamMessage("availability_stale", "X").body).toContain("30 días");
    const hidden = buildResidenceTeamMessage("availability_hidden", "X");
    expect(hidden.body).toContain("45 días");
    expect(hidden.body.toLowerCase()).toContain("actualiz");
  });

  it("en la campana lleva a la pantalla de disponibilidad", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(notificationHref({ entityType: "residence_availability", entityId: id, area: "residence" })).toBe(`/residence/${id}/availability`);
    expect(notificationHref({ entityType: "residence_availability", entityId: "x/y", area: "residence" })).toBe("/residence/dashboard");
  });
});
