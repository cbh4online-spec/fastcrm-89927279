import { describe, expect, it } from "vitest";
import { decideReminder, pickDefaultCalendarId } from "./appointmentReminders";

// Dezembro: Lisboa = UTC. Agendamento a 9 de dezembro às 15h00.
const start = "2026-12-09T15:00:00.000Z";
const facts = (reminderType: string, dueAt: string, extra: Partial<{ appointmentStart: string | null; appointmentStatus: string | null }> = {}) => ({
  reminderType,
  dueAt,
  appointmentStart: start,
  appointmentStatus: "scheduled",
  ...extra,
});

describe("decideReminder", () => {
  it("espera até à hora e envia quando ela chega", () => {
    expect(decideReminder(facts("reminder_24h", "2026-12-08T15:00:00Z"), new Date("2026-12-08T14:59:00Z"))).toBe("wait");
    expect(decideReminder(facts("reminder_24h", "2026-12-08T15:00:00Z"), new Date("2026-12-08T15:01:00Z"))).toBe("send");
    expect(decideReminder(facts("reminder_15m", "2026-12-09T14:45:00Z"), new Date("2026-12-09T14:46:00Z"))).toBe("send");
  });

  it("não envia quando a tolerância passou ou o agendamento já começou", () => {
    expect(decideReminder(facts("reminder_24h", "2026-12-08T15:00:00Z"), new Date("2026-12-08T19:30:00Z"))).toBe("expired");
    expect(decideReminder(facts("reminder_1h", "2026-12-09T14:00:00Z"), new Date("2026-12-09T14:30:00Z"))).toBe("expired");
    expect(decideReminder(facts("reminder_15m", "2026-12-09T14:45:00Z"), new Date("2026-12-09T15:00:00Z"))).toBe("expired");
  });

  it("de noite espera; se entretanto a tolerância passar, expira", () => {
    const early = facts("reminder_2h", "2026-12-09T05:00:00Z", { appointmentStart: "2026-12-09T07:00:00.000Z" });
    expect(decideReminder(early, new Date("2026-12-09T05:10:00Z"))).toBe("outside_hours");
    expect(decideReminder(early, new Date("2026-12-09T06:00:00Z"))).toBe("expired");
  });

  it("não lembra agendamentos cancelados, concluídos, remarcados ou apagados", () => {
    const at = new Date("2026-12-08T15:01:00Z");
    for (const status of ["cancelled", "completed", "no_show", "rescheduled"]) {
      expect(decideReminder(facts("reminder_24h", "2026-12-08T15:00:00Z", { appointmentStatus: status }), at)).toBe("appointment_closed");
    }
    expect(decideReminder(facts("reminder_24h", "2026-12-08T15:00:00Z", { appointmentStart: null }), at)).toBe("appointment_closed");
  });

  it("não envia o texto antigo quando a hora do agendamento mudou", () => {
    const moved = facts("reminder_24h", "2026-12-08T15:00:00Z", { appointmentStart: "2026-12-09T17:00:00.000Z" });
    expect(decideReminder(moved, new Date("2026-12-08T15:01:00Z"))).toBe("appointment_moved");
  });

  it("a confirmação de uma marcação sai quando o FastCRM abre, até o agendamento começar", () => {
    const confirmation = facts("confirmation", "2026-12-08T23:30:00Z");
    expect(decideReminder(confirmation, new Date("2026-12-08T23:31:00Z"))).toBe("outside_hours");
    expect(decideReminder(confirmation, new Date("2026-12-09T09:00:00Z"))).toBe("send");
    expect(decideReminder(confirmation, new Date("2026-12-09T15:00:00Z"))).toBe("expired");
    expect(decideReminder({ ...confirmation, appointmentStatus: "cancelled" }, new Date("2026-12-09T09:00:00Z"))).toBe("appointment_closed");
  });

  it("ignora tipos que não são lembretes de agendamento", () => {
    expect(decideReminder(facts("followup_after", "2026-12-08T15:00:00Z"), new Date("2026-12-08T15:01:00Z"))).toBe("unsupported");
  });
});

describe("pickDefaultCalendarId", () => {
  const calendars = [
    { id: "antigo", created_by: "outra" },
    { id: "meu", created_by: "eu" },
    { id: "equipa", created_by: "outra" },
  ];
  it("prefere o último usado, depois o do utilizador, depois o mais antigo", () => {
    expect(pickDefaultCalendarId(calendars, "eu", "equipa")).toBe("equipa");
    expect(pickDefaultCalendarId(calendars, "eu", "apagado")).toBe("meu");
    expect(pickDefaultCalendarId(calendars, "ninguem", null)).toBe("antigo");
    expect(pickDefaultCalendarId([], "eu", "equipa")).toBeNull();
  });
});
