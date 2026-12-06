import { describe, expect, it } from "vitest";
import { decideDue, defaultScheduleSlot, describeScheduleSlot, isWithinSendingHours, lisbonDateTimeToIso, validateScheduleSlot } from "./scheduledSend";

// Dezembro: Lisboa = UTC. Julho: Lisboa = UTC+1.
const now = new Date("2026-12-06T22:50:00Z");

describe("lisbonDateTimeToIso", () => {
  it("converte a hora de Lisboa, no inverno e no verão", () => {
    expect(lisbonDateTimeToIso("2026-12-07", "09:00")).toBe("2026-12-07T09:00:00.000Z");
    expect(lisbonDateTimeToIso("2026-07-07", "09:00")).toBe("2026-07-07T08:00:00.000Z");
    expect(lisbonDateTimeToIso("07/12/2026", "09:00")).toBeNull();
    expect(lisbonDateTimeToIso("2026-12-07", "25:00")).toBeNull();
  });
});

describe("validateScheduleSlot", () => {
  it("sugere amanhã às 9h00 e aceita essa sugestão", () => {
    const slot = defaultScheduleSlot(now);
    expect(slot).toEqual({ date: "2026-12-07", time: "09:00" });
    expect(validateScheduleSlot(slot.date, slot.time, now)).toBeNull();
  });
  it("amanhã é o dia seguinte de Lisboa, também nas mudanças de hora", () => {
    // 25 de outubro, 00h30 em Lisboa (noite em que a hora atrasa) e 28 de março, 23h30 (hora adianta).
    expect(defaultScheduleSlot(new Date("2026-10-24T23:30:00Z")).date).toBe("2026-10-26");
    expect(defaultScheduleSlot(new Date("2027-03-27T23:30:00Z")).date).toBe("2027-03-28");
    expect(defaultScheduleSlot(new Date("2026-12-31T12:00:00Z")).date).toBe("2027-01-01");
  });
  it("recusa o passado, a noite e datas muito distantes", () => {
    expect(validateScheduleSlot("2026-12-06", "22:00", now)).toMatch(/futuro/);
    expect(validateScheduleSlot("2026-12-07", "07:59", now)).toMatch(/8h00/);
    expect(validateScheduleSlot("2026-12-07", "22:01", now)).toMatch(/8h00/);
    expect(validateScheduleSlot("2026-12-07", "22:00", now)).toBeNull();
    expect(validateScheduleSlot("2027-03-01", "10:00", now)).toMatch(/60 dias/);
    expect(validateScheduleSlot("", "", now)).toMatch(/data/);
  });
});

describe("decideDue", () => {
  const scheduled = "2026-12-07T09:00:00.000Z";
  it("espera, envia, respeita a noite e desiste ao fim de um dia", () => {
    expect(decideDue(scheduled, new Date("2026-12-07T08:59:00Z"))).toBe("wait");
    expect(decideDue(scheduled, new Date("2026-12-07T09:00:30Z"))).toBe("send");
    expect(decideDue(scheduled, new Date("2026-12-07T15:00:00Z"))).toBe("send");
    expect(decideDue(scheduled, new Date("2026-12-07T23:30:00Z"))).toBe("outside_hours");
    expect(decideDue(scheduled, new Date("2026-12-08T08:30:00Z"))).toBe("send");
    expect(decideDue(scheduled, new Date("2026-12-08T09:01:00Z"))).toBe("too_late");
    expect(decideDue("lixo", now)).toBe("wait");
  });
  it("o horário é o de Lisboa, também no verão", () => {
    expect(isWithinSendingHours(new Date("2026-07-07T06:59:00Z"))).toBe(false);
    expect(isWithinSendingHours(new Date("2026-07-07T07:00:00Z"))).toBe(true);
    expect(isWithinSendingHours(new Date("2026-07-07T21:00:00Z"))).toBe(true);
    expect(isWithinSendingHours(new Date("2026-07-07T21:01:00Z"))).toBe(false);
  });
});

describe("describeScheduleSlot", () => {
  it("diz hoje, amanhã ou a data", () => {
    const morning = new Date("2026-12-06T10:00:00Z");
    expect(describeScheduleSlot("2026-12-06T18:30:00Z", morning)).toBe("hoje às 18:30");
    expect(describeScheduleSlot("2026-12-07T09:00:00Z", morning)).toBe("amanhã às 09:00");
    expect(describeScheduleSlot("2026-12-12T10:00:00Z", morning)).toBe("12/12 às 10:00");
  });
});
