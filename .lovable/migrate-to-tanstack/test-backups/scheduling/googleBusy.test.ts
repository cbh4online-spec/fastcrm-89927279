import { describe, expect, it } from "vitest";
import { googleEventsToBusy, overlapsBusy } from "../../../supabase/functions/_shared/googleBusy";

describe("googleEventsToBusy", () => {
  it("conta eventos normais e ignora cancelados, «Disponível» e convites recusados", () => {
    const busy = googleEventsToBusy([
      { start: { dateTime: "2026-12-10T09:30:00Z" }, end: { dateTime: "2026-12-10T10:00:00Z" } },
      { status: "cancelled", start: { dateTime: "2026-12-10T11:00:00Z" }, end: { dateTime: "2026-12-10T11:30:00Z" } },
      { transparency: "transparent", start: { date: "2026-12-10" }, end: { date: "2026-12-11" } },
      {
        attendees: [{ self: true, responseStatus: "declined" }],
        start: { dateTime: "2026-12-10T15:00:00Z" },
        end: { dateTime: "2026-12-10T16:00:00Z" },
      },
      { start: { dateTime: "2026-07-10T10:30:00+01:00" }, end: { dateTime: "2026-07-10T11:30:00+01:00" } },
      { start: {}, end: {} },
    ]);
    expect(busy).toEqual([
      { start_time: "2026-12-10T09:30:00.000Z", end_time: "2026-12-10T10:00:00.000Z" },
      { start_time: "2026-07-10T09:30:00.000Z", end_time: "2026-07-10T10:30:00.000Z" },
    ]);
  });

  it("um dia inteiro marcado como ocupado bloqueia o dia", () => {
    const busy = googleEventsToBusy([{ start: { date: "2026-12-11" }, end: { date: "2026-12-12" } }]);
    expect(overlapsBusy(busy, "2026-12-11T10:00:00Z", "2026-12-11T10:30:00Z")).toBe(true);
    expect(overlapsBusy(busy, "2026-12-12T10:00:00Z", "2026-12-12T10:30:00Z")).toBe(false);
  });
});

describe("overlapsBusy", () => {
  const busy = [{ start_time: "2026-12-10T10:30:00.000Z", end_time: "2026-12-10T11:30:00.000Z" }];
  it("deteta sobreposição parcial e aceita horas encostadas", () => {
    expect(overlapsBusy(busy, "2026-12-10T10:45:00Z", "2026-12-10T11:15:00Z")).toBe(true);
    expect(overlapsBusy(busy, "2026-12-10T10:00:00Z", "2026-12-10T10:45:00Z")).toBe(true);
    expect(overlapsBusy(busy, "2026-12-10T10:00:00Z", "2026-12-10T10:30:00Z")).toBe(false);
    expect(overlapsBusy(busy, "2026-12-10T11:30:00Z", "2026-12-10T12:00:00Z")).toBe(false);
  });
});
