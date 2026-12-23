import { describe, it, expect } from "vitest";
import { appointmentEnd, overlappingEvents, validateAppointmentStart } from "@/lib/mcp/appointments";

const NOW = new Date("2026-12-10T12:00:00Z");
const event = (start: string, end: string, status = "scheduled") => ({ id: start, title: "Evento", start_time: start, end_time: end, status });

describe("regras dos agendamentos do conector", () => {
  it("só aceita datas válidas, futuras e até 180 dias", () => {
    expect(validateAppointmentStart("2026-12-12T10:45:00Z", NOW)).toBeNull();
    expect(validateAppointmentStart("sábado", NOW)).not.toBeNull();
    expect(validateAppointmentStart("2026-12-10T11:00:00Z", NOW)).not.toBeNull();
    expect(validateAppointmentStart("2027-12-10T11:00:00Z", NOW)).not.toBeNull();
  });

  it("calcula o fim pela duração", () => {
    expect(appointmentEnd("2026-12-12T10:45:00.000Z", 30)).toBe("2026-12-12T11:15:00.000Z");
  });

  it("deteta sobreposições e ignora eventos encostados ou cancelados", () => {
    const start = "2026-12-12T10:45:00Z";
    const end = "2026-12-12T11:15:00Z";
    const events = [
      event("2026-12-12T10:00:00Z", "2026-12-12T10:45:00Z"),
      event("2026-12-12T11:15:00Z", "2026-12-12T12:00:00Z"),
      event("2026-12-12T11:00:00Z", "2026-12-12T11:30:00Z"),
      event("2026-12-12T10:30:00Z", "2026-12-12T11:00:00Z", "cancelled"),
      event("2026-12-12T10:50:00Z", "2026-12-12T11:00:00Z", "confirmed"),
    ];
    expect(overlappingEvents(events, start, end).map((e) => e.start_time)).toEqual(["2026-12-12T11:00:00Z", "2026-12-12T10:50:00Z"]);
  });
});
