import { describe, expect, it } from "vitest";
import { canConfirmSequenceMessage, isFutureSequenceStart, nextSequenceStart, parseSequenceDateInput, renderTaskSequenceMessage, sequenceMessageHasMissingData } from "@/lib/tasks/taskSequence";

describe("First-step Lisbon scheduling", () => {
  it("defaults to the next half hour inside 08:00–22:00", () => expect(nextSequenceStart(new Date("2026-12-06T10:11:00Z"))).toEqual({ ymd: "2026-12-06", time: "10:30" }));
  it("does not default to an already elapsed half hour", () => expect(nextSequenceStart(new Date("2026-12-06T10:30:00Z"))).toEqual({ ymd: "2026-12-06", time: "11:00" }));
  it("23:30 schedules tomorrow at 08:00", () => expect(nextSequenceStart(new Date("2026-12-06T23:30:00Z"))).toEqual({ ymd: "2026-12-07", time: "08:00" }));
  it("before opening also defaults to tomorrow at 08:00", () => expect(nextSequenceStart(new Date("2026-12-06T07:30:00Z"))).toEqual({ ymd: "2026-12-07", time: "08:00" }));
  it("the next half hour cannot be the closing time", () => expect(nextSequenceStart(new Date("2026-12-06T21:45:00Z"))).toEqual({ ymd: "2026-12-07", time: "08:00" }));
  it("summer uses Lisbon wall time, not browser UTC", () => expect(nextSequenceStart(new Date("2026-07-06T09:11:00Z"))).toEqual({ ymd: "2026-07-06", time: "10:30" }));
  it("rejects past and exact-now instants", () => {
    expect(isFutureSequenceStart("2026-12-06", "09:00", new Date("2026-12-06T10:00Z"))).toBe(false);
    expect(isFutureSequenceStart("2026-12-06", "10:00", new Date("2026-12-06T10:00Z"))).toBe(false);
    expect(isFutureSequenceStart("2026-12-07", "10:00", new Date("2026-12-06T10:00Z"))).toBe(true);
  });
  it("rejects malformed dates and times", () => { expect(isFutureSequenceStart("2026-02-30", "10:00")).toBe(false); expect(isFutureSequenceStart("2026-12-07", "25:00")).toBe(false); });
  it("interprets 07/12/2026 as 7 December, not 12 July", () => expect(parseSequenceDateInput("07/12/2026")).toBe("2026-12-07"));
  it("rejects impossible dates instead of normalizing them", () => expect(parseSequenceDateInput("30/02/2026")).toBe(""));
});
describe("Real message variables", () => {
  it("preserves literal names instead of treating them as replacement expressions", () => expect(renderTaskSequenceMessage("{{primeiro_nome}} / {{nome}}", { name: "Ana $& Silva" })).toBe("Ana / Ana $& Silva"));
  it("does not invent an appointment when none was supplied", () => expect(sequenceMessageHasMissingData(renderTaskSequenceMessage("{{horario_proposto}}", { name: "Ana" }))).toBe(true));
  it("accepts an explicitly supplied appointment", () => expect(sequenceMessageHasMissingData(renderTaskSequenceMessage("{{horario_proposto}}", {}, "07/12/2026 às 10h00"))).toBe(false));
  it("flags an unknown variable instead of silently erasing it", () => expect(sequenceMessageHasMissingData(renderTaskSequenceMessage("{{desconhecida}}", {}))).toBe(true));
});
describe("Manual confirmation eligibility", () => {
  const input = { taskStatus: "pending", enrollmentStatus: "active", sendMode: "manual", logStatus: "task_created" };
  it("allows confirmation for a pending manual step", () => expect(canConfirmSequenceMessage(input)).toBe(true));
  it("never confirms automatic steps", () => expect(canConfirmSequenceMessage({ ...input, sendMode: "automatic" })).toBe(false));
  it("never advances a paused enrollment through confirmation", () => expect(canConfirmSequenceMessage({ ...input, enrollmentStatus: "paused" })).toBe(false));
  it("never confirms a stopped sequence task", () => expect(canConfirmSequenceMessage({ ...input, stopped: true })).toBe(false));
  it("permits completing the task after an interrupted confirmation", () => expect(canConfirmSequenceMessage({ ...input, logStatus: "sent" })).toBe(true));
  it("does not re-confirm a completed task", () => expect(canConfirmSequenceMessage({ ...input, taskStatus: "done" })).toBe(false));
});