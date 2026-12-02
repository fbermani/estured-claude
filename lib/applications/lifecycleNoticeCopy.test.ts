import { describe, expect, it } from "vitest";
import { LIFECYCLE_MAIL_EVENTS, lifecycleCategory, lifecycleCopy, type LifecycleEvent } from "@/lib/applications/lifecycleNoticeCopy";
import { buildResidenceTeamMessage, CATEGORY_BY_EVENT, PERMISSION_BY_EVENT, type ResidenceTeamEvent } from "@/lib/residences/notifyResidenceTeam";

const EVENTS: LifecycleEvent[] = ["promoted", "paused", "reactivated", "reopened", "expired_no_response", "expired_no_payment", "contact_expiring"];
const RESIDENCE_EVENTS: ResidenceTeamEvent[] = [
  "application_promoted_from_queue",
  "application_reactivated",
  "application_reopened",
  "application_expired_no_response",
  "application_expired_no_payment",
  "application_contact_expiring",
];
const FORBIDDEN = /garantiz|mediaci|reserva garantizada|whatsapp|\$|usd|ars|culpa|incumpl/i;

describe("lifecycleCopy (DR81)", () => {
  it("el texto no promete disponibilidad ni usa palabras prohibidas, en ambas audiencias", () => {
    for (const event of EVENTS) {
      for (const audience of ["student", "family"] as const) {
        const c = lifecycleCopy({ event, audience, residenceName: "Casa Norte", studentName: "Lucía F.", deadlineIso: "2026-12-05T15:00:00Z" });
        expect(`${c.title} ${c.body}`, `${event}/${audience}`).not.toMatch(FORBIDDEN);
        expect(c.title.length).toBeGreaterThan(0);
      }
    }
  });
  it("el estudiante no ve su propio nombre y el mail del familiar no lleva el nombre del estudiante", () => {
    for (const event of EVENTS) {
      expect(JSON.stringify(lifecycleCopy({ event, audience: "student", residenceName: "Casa Norte", studentName: "" }))).not.toContain("Lucía");
      const mail = lifecycleCopy({ event, audience: "family", residenceName: "Casa Norte", studentName: "tu familiar" });
      expect(`${mail.title} ${mail.body}`).not.toContain("Lucía");
      expect(`${mail.title} ${mail.body}`).toContain("tu familiar");
    }
  });
  it("las solicitudes cerradas no culpan a la residencia", () => {
    const c = lifecycleCopy({ event: "expired_no_response", audience: "student", residenceName: "Casa Norte", studentName: "" });
    expect(c.body).not.toMatch(/no respondi/i);
  });
  it("mail solo con plazo o resultado final; vencimientos y plazos van por la categoría de plazos", () => {
    expect([...LIFECYCLE_MAIL_EVENTS].sort()).toEqual(["contact_expiring", "expired_no_payment", "expired_no_response"]);
    expect(lifecycleCategory("promoted")).toBe("requests_reservations");
    expect(lifecycleCategory("expired_no_payment")).toBe("deadlines");
  });
});

describe("avisos a la residencia del ciclo de la solicitud (DR81)", () => {
  it("tienen texto genérico, permiso y categoría; sin nombres, montos ni motivos", () => {
    for (const event of RESIDENCE_EVENTS) {
      const m = buildResidenceTeamMessage(event, "Casa Norte");
      expect(m.subject.startsWith("EstuRed")).toBe(true);
      expect(`${m.title} ${m.body} ${m.intro}`, event).not.toMatch(FORBIDDEN);
      expect(`${m.title} ${m.body} ${m.intro}`, event).not.toMatch(/revocaci/i);
      expect(PERMISSION_BY_EVENT[event], event).toBe("applications.review_contact");
      expect(CATEGORY_BY_EVENT[event], event).not.toBe("none");
    }
  });
  it("no culpa a la residencia cuando la solicitud se cierra", () => {
    const m = buildResidenceTeamMessage("application_expired_no_response", "Casa Norte");
    expect(`${m.body} ${m.intro}`).not.toMatch(/no respondiste|no respondi/i);
  });
});
