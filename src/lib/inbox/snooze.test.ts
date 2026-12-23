import { describe, it, expect } from "vitest";
import { isSnoozed, isUnreplied, snoozeOptions } from "./snooze";

const now = new Date("2026-12-07T12:00:00");

describe("adiar conversas", () => {
  it("fica adiada até à hora marcada", () => {
    const conv = { snoozed_until: "2026-12-07T15:00:00", snoozed_at: "2026-12-07T11:00:00", last_message_at: "2026-12-07T10:00:00", last_message_direction: "outbound" };
    expect(isSnoozed(conv, now)).toBe(true);
    expect(isSnoozed(conv, new Date("2026-12-07T15:00:01"))).toBe(false);
  });

  it("volta à lista quando o cliente responde", () => {
    const base = { snoozed_until: "2026-12-08T09:00:00", snoozed_at: "2026-12-07T11:00:00" };
    expect(isSnoozed({ ...base, last_message_at: "2026-12-07T11:30:00", last_message_direction: "inbound" }, now)).toBe(false);
    // Uma mensagem nossa, ou uma do cliente anterior ao adiamento, não acorda a conversa.
    expect(isSnoozed({ ...base, last_message_at: "2026-12-07T11:30:00", last_message_direction: "outbound" }, now)).toBe(true);
    expect(isSnoozed({ ...base, last_message_at: "2026-12-07T10:30:00", last_message_direction: "inbound" }, now)).toBe(true);
  });

  it("sem adiamento, ou com datas inválidas, não está adiada", () => {
    expect(isSnoozed({}, now)).toBe(false);
    expect(isSnoozed({ snoozed_until: null }, now)).toBe(false);
    expect(isSnoozed({ snoozed_until: "não é data" }, now)).toBe(false);
  });

  it("opções rápidas caem no futuro, de manhã quando é outro dia", () => {
    const options = snoozeOptions(now); // segunda-feira, 7 de dezembro de 2026
    expect(options.map((o) => o.id)).toEqual(["1h", "3h", "tomorrow", "next_week"]);
    expect(options.every((o) => o.until.getTime() > now.getTime())).toBe(true);
    const tomorrow = options[2]!.until;
    expect([tomorrow.getDate(), tomorrow.getHours()]).toEqual([8, 9]);
    const monday = options[3]!.until;
    expect([monday.getDay(), monday.getDate(), monday.getHours()]).toEqual([1, 14, 9]);
  });

  it("por responder é quando a última mensagem é do cliente", () => {
    expect(isUnreplied({ last_message_direction: "inbound" })).toBe(true);
    expect(isUnreplied({ last_message_direction: "outbound" })).toBe(false);
    expect(isUnreplied({})).toBe(false);
  });
});
